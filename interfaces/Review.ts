import type { Timestamp } from "./Promotion";

export interface Review {
  reviewId: string;
  itemId: string;
  rating: number;
  review: string;
  userId: string;
  userName: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}
