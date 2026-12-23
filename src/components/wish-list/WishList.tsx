import {
  Alert,
  Box,
  Button,
  Snackbar,
  Typography,
  type AlertColor,
  type SnackbarCloseReason,
} from "@mui/material";
import VisibilityIcon from "../shared/VisibilityIcon";
import AddIcon from "@mui/icons-material/Add";
import { useParams } from "react-router";
import { useAppStore } from "../../zustand/store";
import { useState } from "react";
import ItemsTable from "./ItemsTable";
import NewItemForm from "./NewItemForm";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getWishListQuery, listItemsQuery } from "../../api/endpoint-wrappers";
import ErrorPage from "../error/ErrorPage";
import WishListSkeleton from "./WishListSkeleton";
import type { Item, ListItemsResponse, UpdateItemRequest } from "../../types";
import EditItemForm from "./EditItemForm";
import DeleteItemForm from "./DeleteItemForm";
import {
  cancelItemReservation,
  reserveItem,
  updateItem,
} from "../../api/endpoints";

export default function WishList() {
  const queryClient = useQueryClient();
  const [openNewItemForm, setOpenNewItemForm] = useState(false);
  const [openEditItemForm, setOpenEditItemForm] = useState(false);
  const [openDeleteItemForm, setOpenDeleteItemForm] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState<AlertColor>("error");
  const [selectedItem, setSelectedItem] = useState<Item | undefined>(undefined);
  const { username, wishListId } = useParams();
  const userSession = useAppStore((state) => state.userSession);
  const isWishListOwner = Boolean(
    userSession &&
    username &&
    userSession.username.toLowerCase() === username.toLowerCase(),
  );

  const handleOpenNewItemForm = () => {
    setOpenNewItemForm(true);
  };

  const handleCloseNewItemForm = () => {
    setOpenNewItemForm(false);
  };

  const handleOpenEditItemForm = () => {
    setOpenEditItemForm(true);
  };

  const handleCloseEditItemForm = () => {
    setOpenEditItemForm(false);
  };

  const handleOpenDeleteItemForm = () => {
    setOpenDeleteItemForm(true);
  };

  const handleCloseDeleteItemForm = () => {
    setOpenDeleteItemForm(false);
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

  const handleItemReceived = async () => {
    const request: UpdateItemRequest = { status: "received" };
    const { data, error } = await updateItem(
      username ?? "",
      wishListId ?? "",
      selectedItem?.id ?? 0,
      request,
    );

    if (error) {
      console.error(error);
      setSnackbarMessage(
        "Failed to update the item's status. Please try again.",
      );
      setSnackbarSeverity("error");
      setOpenSnackbar(true);
      return;
    }

    if (data?.item) {
      queryClient.setQueryData(
        // TODO: Store the query key for reusability instead of hardcoding it.
        ["listItemsResponse", username, wishListId],
        (prevState: ListItemsResponse) => ({
          items: prevState.items.map((item) =>
            item.id === data.item.id ? data.item : item,
          ),
        }),
      );
    }
  };

  const handleReserveItem = async () => {
    const { data, error } = await reserveItem(
      username ?? "",
      wishListId ?? "",
      selectedItem?.id ?? 0,
    );

    if (error) {
      console.error(error);
      setSnackbarMessage("Failed to reserve the item. Please try again.");
      setSnackbarSeverity("error");
      setOpenSnackbar(true);
      return;
    }

    if (data?.item) {
      queryClient.setQueryData(
        // TODO: Store the query key for reusability instead of hardcoding it.
        ["listItemsResponse", username, wishListId],
        (prevState: ListItemsResponse) => ({
          items: prevState.items.map((item) =>
            item.id === data.item.id ? data.item : item,
          ),
        }),
      );
    }
  };

  const handleCancelItemReservation = async () => {
    const { data, error } = await cancelItemReservation(
      username ?? "",
      wishListId ?? "",
      selectedItem?.id ?? 0,
    );

    if (error) {
      console.error(error);
      setSnackbarMessage(
        "Failed to cancel the item reservation. Please try again.",
      );
      setSnackbarSeverity("error");
      setOpenSnackbar(true);
      return;
    }

    if (data?.item) {
      queryClient.setQueryData(
        // TODO: Store the query key for reusability instead of hardcoding it.
        ["listItemsResponse", username, wishListId],
        (prevState: ListItemsResponse) => ({
          items: prevState.items.map((item) =>
            item.id === data.item.id ? data.item : item,
          ),
        }),
      );
    }
  };

  const wishListQuery = useQuery({
    // TODO: Store the query key for reusability instead of hardcoding it.
    queryKey: ["getWishListResponse", username, wishListId],
    queryFn: () => getWishListQuery(username, wishListId),
  });

  const itemsQuery = useQuery({
    // TODO: Store the query key for reusability instead of hardcoding it.
    queryKey: ["listItemsResponse", username, wishListId],
    queryFn: () => listItemsQuery(username, wishListId),
  });

  if (wishListQuery.isLoading || itemsQuery.isLoading) {
    return <WishListSkeleton />;
  }

  if (wishListQuery.isError) {
    return <ErrorPage message={wishListQuery.error.message} />;
  }

  if (itemsQuery.isError) {
    return <ErrorPage message={itemsQuery.error.message} />;
  }

  return (
    <>
      {/* Wish list info section */}
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        flexDirection="column"
        // TODO: fetch color from constants
        sx={{ backgroundColor: "#f1f3f4" }}
        py={5}
        px={2}
      >
        <Box display="flex" justifyContent="center" alignItems="center">
          <VisibilityIcon
            visibility={wishListQuery.data?.wishList.visibility ?? ""}
            size="large"
          />
          <Typography variant="h4" textAlign="center" ml={1}>
            {wishListQuery.data?.wishList.name}
          </Typography>
        </Box>
        <Typography>Owned by {username}</Typography>
      </Box>

      {/* Items section */}
      <Box display="flex" flexDirection="column" m={2}>
        <Box display="flex" justifyContent="center" alignItems="center" mb={2}>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>
            Items
          </Typography>
          {isWishListOwner && (
            <Button
              size="large"
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenNewItemForm}
            >
              Add item
            </Button>
          )}
        </Box>

        {itemsQuery.data?.items.length ? (
          <ItemsTable
            userSession={userSession}
            isWishListOwner={isWishListOwner}
            items={itemsQuery.data?.items}
            selectedItem={selectedItem}
            setSelectedItem={setSelectedItem}
            handleOpenEditItemForm={handleOpenEditItemForm}
            handleOpenDeleteItemForm={handleOpenDeleteItemForm}
            handleItemReceived={handleItemReceived}
            handleReserveItem={handleReserveItem}
            handleCancelItemReservation={handleCancelItemReservation}
          />
        ) : (
          <Typography>There are no items to display.</Typography>
        )}
      </Box>

      {/* Dialog windows. */}
      <NewItemForm
        open={openNewItemForm}
        handleClose={handleCloseNewItemForm}
        username={username}
        wishListId={wishListId}
      />
      <EditItemForm
        open={openEditItemForm}
        handleClose={handleCloseEditItemForm}
        username={username}
        wishListId={wishListId}
        item={selectedItem}
      />
      <DeleteItemForm
        open={openDeleteItemForm}
        handleClose={handleCloseDeleteItemForm}
        username={username}
        wishListId={wishListId}
        item={selectedItem}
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
