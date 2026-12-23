export interface ApiResponse<T> {
  status: number;
  data?: T;
  error?: Error;
}

export interface UserSession {
  email: string;
  username: string;
  avatar?: string;
  accessToken: string;
}

export interface UserResult {
  username: string;
  avatar?: string;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignInResponse {
  userSession: UserSession;
}

export interface SignUpRequest {
  username: string;
  email: string;
  password: string;
}

export interface SignUpResponse {
  userSession: UserSession;
}

export interface RefreshResponse {
  userSession: UserSession;
}

export interface GetUserProfileResponse {
  profile: Profile;
}

export interface WishList {
  id: number;
  userId: number;
  name: string;
  visibility: string;
  createdAt: string;
  updatedAt: string;
}

export interface Item {
  id: number;
  wishListId: number;
  url: string;
  name: string;
  price: number;
  status: string;
  reservedByUserId: number;
  createdAt: string;
  updatedAt: string;
  reservedByUsername: string;
}

export interface Profile {
  id: number;
  userId: number;
  avatar: string;
  createdAt: string;
  updatedAt: string;
  username: string;
}

export interface CreateWishListRequest {
  wishList: {
    name: string;
    visibility: string;
  };
}

export interface CreateWishListResponse {
  wishList: WishList;
}

export interface UpdateWishListRequest {
  name: string;
  visibility: string;
}

export interface UpdateWishListResponse {
  wishList: WishList;
}

export interface ListWishListsResponse {
  wishLists: WishList[];
}

export interface GetWishListResponse {
  wishList: WishList;
}

export interface CreateItemRequest {
  item: {
    url: string;
    name: string;
    price: number;
  };
}

export interface CreateItemResponse {
  item: Item;
}

export interface UpdateItemRequest {
  url?: string;
  name?: string;
  price?: number;
  status?: string;
  reservedByUserId?: number;
}

export interface UpdateItemResponse {
  item: Item;
}

export interface ListItemsResponse {
  items: Item[];
}

export interface ReserveItemResponse {
  item: Item;
}

export interface CancelItemReservationResponse {
  item: Item;
}

export interface ListUsersResponse {
  users: UserResult[];
  nextPageToken?: string;
}

export interface UploadAvatarResponse {
  avatarUrl: string;
}

export interface ErrorInfo {
  code: number;
  message: string;
}

export interface ErrorResponse {
  error: ErrorInfo;
}
