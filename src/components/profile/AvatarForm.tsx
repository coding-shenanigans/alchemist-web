import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormHelperText,
  Slider,
  Typography,
} from "@mui/material";
import { useFormik } from "formik";
import { useEffect, useState } from "react";
import { uploadAvatar } from "../../api/endpoints";
import * as yup from "yup";
import { useQueryClient } from "@tanstack/react-query";
import type { GetUserProfileResponse } from "../../types";
import { useAppStore } from "../../zustand/store";
import type { Area } from "react-easy-crop";
import { cropImage } from "../../crop-image";
import Cropper from "react-easy-crop";
import AddPhotoAlternateIcon from "@mui/icons-material/AddPhotoAlternate";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MiB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const validationSchema = yup.object({
  avatar: yup
    .mixed<File>()
    .required("Please select an image.")
    .test(
      "fileSize",
      "The image size should not exceed 5 MiB.",
      (f) => !f || f.size <= MAX_IMAGE_SIZE,
    )
    .test(
      "fileType",
      "Supported image types: JPEG, PNG, and WebP.",
      (f) => !f || ALLOWED_IMAGE_TYPES.includes(f.type),
    ),
});

interface AvatarFormProps {
  open: boolean;
  handleClose: () => void;
  username: string | undefined;
}

interface AvatarFormValues {
  avatar: File | undefined;
  apiErrorMessage: string;
}

export default function AvatarForm(props: AvatarFormProps) {
  const queryClient = useQueryClient();
  const setAvatar = useAppStore((state) => state.setAvatar);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area>();

  useEffect(() => {
    // Cleanup function to revoke the preview URL when it changes or the
    // component unmounts.
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const formik = useFormik<AvatarFormValues>({
    initialValues: {
      avatar: undefined,
      apiErrorMessage: "",
    },
    validationSchema,
    onSubmit: async (values) => {
      formik.setFieldValue("apiErrorMessage", "");

      if (!values.avatar || !previewUrl || !area) {
        return;
      }

      let croppedImage: File;
      try {
        croppedImage = await cropImage(previewUrl, area);
      } catch (error) {
        console.error(error);
        formik.setFieldValue(
          "apiErrorMessage",
          "Failed to process the image. Please try a different one.",
        );
        return;
      }

      const username = props.username ?? "";
      const { data, error } = await uploadAvatar(username, croppedImage);

      if (error) {
        formik.setFieldValue("apiErrorMessage", error.message);
        return;
      }

      if (data?.avatarUrl) {
        // Update the avatar in the profile.
        queryClient.setQueryData(
          // TODO: Store the query key for reusability.
          ["getUserProfileResponse", props.username],
          (prevState: GetUserProfileResponse | undefined) =>
            prevState && {
              profile: { ...prevState.profile, avatar: data.avatarUrl },
            },
        );

        // Update the avatar in the user session.
        setAvatar(data.avatarUrl);
      }

      handleCloseAndReset();
    },
  });

  const handleCloseAndReset = () => {
    formik.resetForm();
    setPreviewUrl(undefined);
    props.handleClose();
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(undefined);

    event.target.value = "";
    formik.setFieldValue("apiErrorMessage", "");
    formik.setFieldValue("avatar", file);
    formik.setFieldTouched("avatar", true, false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const fileInput = (
    <input
      type="file"
      accept={ALLOWED_IMAGE_TYPES.join(",")}
      style={{
        position: "absolute",
        width: "1px",
        height: "1px",
        margin: "-1px",
        overflow: "hidden",
        clipPath: "inset(50%)",
        padding: 0,
        border: 0,
        whiteSpace: "nowrap",
      }}
      onChange={handleAvatarChange}
    />
  );

  const focusRing = {
    "&:has(:focus-visible)": { outline: "2px solid", outlineOffset: "2px" },
  };

  return (
    <Dialog
      open={props.open}
      onClose={handleCloseAndReset}
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle>Change avatar</DialogTitle>
      <DialogContent>
        <Box
          component="form"
          id="avatar-form"
          onSubmit={formik.handleSubmit}
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {formik.values.apiErrorMessage && (
            <Alert
              variant="filled"
              severity="error"
              sx={{ mb: 1 }}
              onClose={() => {
                formik.setFieldValue("apiErrorMessage", "");
              }}
            >
              {formik.values.apiErrorMessage}
            </Alert>
          )}
          {Boolean(previewUrl) && !formik.errors.avatar ? (
            <>
              <Box sx={{ position: "relative", width: "100%", height: 300 }}>
                <Cropper
                  image={previewUrl}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(_, pixels) => setArea(pixels)}
                />
              </Box>
              <Slider
                aria-label="Zoom"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(_, value) => setZoom(value)}
              />
              <Button
                component="label"
                role={undefined}
                tabIndex={-1}
                sx={focusRing}
              >
                Select a different image {fileInput}
              </Button>
            </>
          ) : (
            <>
              <ButtonBase
                component="label"
                role={undefined}
                tabIndex={-1}
                sx={{
                  width: "100%",
                  height: 300, // same as the cropper
                  flexDirection: "column",
                  gap: 1,
                  border: "2px dashed",
                  borderColor: "divider",
                  borderRadius: 2,
                  color: "text.secondary",
                  "&:hover": {
                    borderColor: "primary.main",
                    bgcolor: "action.hover",
                  },
                  ...focusRing,
                }}
              >
                <AddPhotoAlternateIcon sx={{ fontSize: 64 }} />
                <Typography>Upload image</Typography>
                <Typography variant="caption">
                  JPEG, PNG or WebP, up to 5 MiB
                </Typography>
                {fileInput}
              </ButtonBase>
            </>
          )}
          {formik.touched.avatar && formik.errors.avatar && (
            <FormHelperText error role="alert">
              {formik.errors.avatar}
            </FormHelperText>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button color="error" onClick={handleCloseAndReset}>
          Cancel
        </Button>
        <Button
          variant="contained"
          type="submit"
          form="avatar-form"
          loading={formik.isSubmitting}
          loadingPosition="end"
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
