import {
  Alert,
  Avatar,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormHelperText,
} from "@mui/material";
import { useFormik } from "formik";
import { useEffect, useState } from "react";
import { uploadAvatar } from "../../api/endpoints";
import * as yup from "yup";
import { useQueryClient } from "@tanstack/react-query";
import type { GetUserProfileResponse } from "../../types";
import { useAppStore } from "../../zustand/store";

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
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);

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
      if (!values.avatar) {
        return;
      }

      const username = props.username ?? "";

      const { data, error } = await uploadAvatar(username, values.avatar);

      if (error) {
        formik.setFieldValue("apiErrorMessage", error.message);
        return;
      }

      if (data?.avatarUrl) {
        // Update the avatar in the profile.
        queryClient.setQueryData(
          // TODO: Store the query key for reusability.
          ["getUserProfileResponse", props.username],
          (prevState: GetUserProfileResponse) => ({
            profile: { ...prevState.profile, avatar: data.avatarUrl },
          }),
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
    event.target.value = "";
    formik.setFieldValue("avatar", file);
    formik.setFieldTouched("avatar", true, false);
    setPreviewUrl(file ? URL.createObjectURL(file) : undefined);
  };

  return (
    <Dialog
      open={props.open}
      onClose={handleCloseAndReset}
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle>Select an image</DialogTitle>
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
          <ButtonBase
            component="label"
            role={undefined}
            tabIndex={-1}
            aria-label="Avatar image"
            sx={{
              borderRadius: "50%",
              "&:has(:focus-visible)": {
                outline: "2px solid",
                outlineOffset: "2px",
              },
            }}
          >
            <Avatar
              alt="Upload new avatar"
              src={previewUrl}
              sx={{ width: 192, height: 192 }}
            />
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
          </ButtonBase>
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
