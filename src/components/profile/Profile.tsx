import { useState } from "react";
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  CircularProgress,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  Typography,
  type AlertColor,
  type SnackbarCloseReason,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useParams } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getUserProfileQuery,
  listWishListsQuery,
} from "../../api/endpoint-wrappers";
import ProfileSkeleton from "./ProfileSkeleton";
import ErrorPage from "../error/ErrorPage";
import WishListsTable from "./WishListsTable";
import NewWishListForm from "./NewWishListForm";
import EditWishListForm from "./EditWishListForm";
import type { GetUserProfileResponse, WishList } from "../../types";
import DeleteWishListForm from "./DeleteWishListForm";
import { useAppStore } from "../../zustand/store";
import EditIcon from "@mui/icons-material/Edit";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import DeleteIcon from "@mui/icons-material/Delete";
import AvatarForm from "./AvatarForm";
import { deleteAvatar } from "../../api/endpoints";

export default function Profile() {
  const setAvatar = useAppStore((state) => state.setAvatar);
  const queryClient = useQueryClient();
  const [openNewWishListForm, setOpenNewWishListForm] = useState(false);
  const [openEditWishListForm, setOpenEditWishListForm] = useState(false);
  const [openDeleteWishListForm, setOpenDeleteWishListForm] = useState(false);
  const [openAvatarForm, setOpenAvatarForm] = useState(false);
  const [selectedWishList, setSelectedWishList] = useState<
    WishList | undefined
  >(undefined);
  const { username } = useParams();
  const userSession = useAppStore((state) => state.userSession);
  const isProfileOwner = Boolean(
    userSession &&
    username &&
    userSession.username.toLowerCase() === username.toLowerCase(),
  );
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openAvatarMenu = Boolean(anchorEl);
  const [isRemovingAvatar, setIsRemovingAvatar] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState<AlertColor>("error");

  const handleOpenNewWishListForm = () => {
    setOpenNewWishListForm(true);
  };

  const handleCloseNewWishListForm = () => {
    setOpenNewWishListForm(false);
  };

  const handleOpenEditWishListForm = () => {
    setOpenEditWishListForm(true);
  };

  const handleCloseEditWishListForm = () => {
    setOpenEditWishListForm(false);
  };

  const handleOpenDeleteWishListForm = () => {
    setOpenDeleteWishListForm(true);
  };

  const handleCloseDeleteWishListForm = () => {
    setOpenDeleteWishListForm(false);
  };

  const handleOpenAvatarMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleCloseAvatarMenu = () => {
    setAnchorEl(null);
  };

  const handleOpenAvatarForm = () => {
    setOpenAvatarForm(true);
  };

  const handleCloseAvatarForm = () => {
    setOpenAvatarForm(false);
  };

  const handleCloseSnackbar = (
    _event: React.SyntheticEvent | Event,
    reason?: SnackbarCloseReason,
  ) => {
    if (reason === "clickaway") {
      return;
    }

    setOpenSnackbar(false);
  };

  const handleRemoveAvatar = async () => {
    handleCloseAvatarMenu();

    setIsRemovingAvatar(true);
    const { error } = await deleteAvatar(username ?? "");
    setIsRemovingAvatar(false);

    if (error) {
      console.error(error);
      setSnackbarMessage("Failed to remove the avatar. Please try again.");
      setSnackbarSeverity("error");
      setOpenSnackbar(true);
      return;
    }

    // Remove the avatar from the profile.
    queryClient.setQueryData(
      // TODO: Store the query key for reusability.
      ["getUserProfileResponse", username],
      (prevState: GetUserProfileResponse) => ({
        profile: { ...prevState.profile, avatar: undefined },
      }),
    );

    // Remove the avatar from the user session.
    setAvatar(undefined);
  };

  const userProfileQuery = useQuery({
    // TODO: Store the query key for reusability instead of hardcoding it.
    queryKey: ["getUserProfileResponse", username],
    queryFn: () => getUserProfileQuery(username),
  });

  const wishListsQuery = useQuery({
    // TODO: Store the query key for reusability instead of hardcoding it.
    queryKey: ["listWishListsResponse", username],
    queryFn: () => listWishListsQuery(username),
  });

  if (userProfileQuery.isLoading || wishListsQuery.isLoading) {
    return <ProfileSkeleton />;
  }

  if (userProfileQuery.isError) {
    return <ErrorPage message={userProfileQuery.error.message} />;
  }

  if (wishListsQuery.isError) {
    return <ErrorPage message={wishListsQuery.error.message} />;
  }

  return (
    <>
      {/* Profile section */}
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        flexDirection="column"
        py={5}
        px={2}
        // TODO: fetch color from constants
        sx={{ backgroundColor: "#f1f3f4" }}
      >
        {isProfileOwner ? (
          <>
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              badgeContent={
                <IconButton
                  onClick={handleOpenAvatarMenu}
                  sx={{
                    backgroundColor: "#ffffff",
                    border: 1,
                    borderColor: "divider",
                    "&:hover": { backgroundColor: "#f1f3f4" },
                  }}
                >
                  <EditIcon />
                </IconButton>
              }
            >
              <Box sx={{ position: "relative", display: "inline-flex" }}>
                <Avatar
                  alt="user avatar"
                  src={userProfileQuery.data?.profile.avatar}
                  sx={{
                    width: 192,
                    height: 192,
                    mb: 1,
                    opacity: isRemovingAvatar ? 0.5 : 1,
                  }}
                />
                {isRemovingAvatar && (
                  <CircularProgress
                    aria-label="Removing avatar"
                    sx={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      mt: "-20px",
                      ml: "-20px",
                    }}
                  />
                )}
              </Box>
            </Badge>
            <Menu
              anchorEl={anchorEl}
              open={openAvatarMenu}
              onClose={handleCloseAvatarMenu}
            >
              <MenuItem
                onClick={() => {
                  handleCloseAvatarMenu();
                  handleOpenAvatarForm();
                }}
              >
                <ListItemIcon>
                  <PhotoCameraIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Change avatar</ListItemText>
              </MenuItem>
              <MenuItem
                disabled={isRemovingAvatar}
                onClick={handleRemoveAvatar}
              >
                <ListItemIcon>
                  <DeleteIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Remove avatar</ListItemText>
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Avatar
            alt="user avatar"
            src={userProfileQuery.data?.profile.avatar}
            sx={{ width: 192, height: 192, mb: 1 }}
          />
        )}
        <Typography variant="h4">
          {userProfileQuery.isLoading
            ? ""
            : userProfileQuery.data?.profile.username}
        </Typography>
      </Box>

      {/* Wish lists section. */}
      <Box display="flex" flexDirection="column" m={2}>
        <Box display="flex" justifyContent="center" alignItems="center" mb={2}>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            Wish Lists
          </Typography>
          {isProfileOwner && (
            <Button
              size="large"
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenNewWishListForm}
            >
              Create wish list
            </Button>
          )}
        </Box>

        {wishListsQuery.data?.wishLists?.length ? (
          <WishListsTable
            username={username}
            isProfileOwner={isProfileOwner}
            wishLists={wishListsQuery.data.wishLists}
            setSelectedWishList={setSelectedWishList}
            handleOpenEditWishListForm={handleOpenEditWishListForm}
            handleOpenDeleteWishListForm={handleOpenDeleteWishListForm}
          />
        ) : (
          <Typography>There are no wish lists to display.</Typography>
        )}
      </Box>

      {/* Dialog windows. */}
      <NewWishListForm
        open={openNewWishListForm}
        handleClose={handleCloseNewWishListForm}
        username={username}
      />
      <EditWishListForm
        open={openEditWishListForm}
        handleClose={handleCloseEditWishListForm}
        username={username}
        wishList={selectedWishList}
      />
      <DeleteWishListForm
        open={openDeleteWishListForm}
        handleClose={handleCloseDeleteWishListForm}
        username={username}
        wishList={selectedWishList}
      />
      <AvatarForm
        open={openAvatarForm}
        handleClose={handleCloseAvatarForm}
        username={username}
      />

      {/* TODO: Extract snackbar into the global scope, so it can be reused
      by other components. */}
      <Snackbar
        open={openSnackbar}
        autoHideDuration={6000}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        onClose={handleCloseSnackbar}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbarSeverity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </>
  );
}
