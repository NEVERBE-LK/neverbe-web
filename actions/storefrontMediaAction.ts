import axiosInstance from "./axiosInstance";

export interface StorefrontMediaItem {
  id: string;
  slot: "hero_slide" | "category_card" | "editorial_feature" | "banner";
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageUrl: string;
  altText?: string;
  fileName?: string;
  order: number;
  isActive: boolean;
}

export const getStorefrontMedia = async (
  slot?: StorefrontMediaItem["slot"],
): Promise<StorefrontMediaItem[]> => {
  try {
    const res = await axiosInstance.get("/web/storefront-media", {
      params: slot ? { slot } : undefined,
    });
    return Array.isArray(res.data) ? res.data : [];
  } catch (error) {
    console.error("Failed to fetch storefront media:", error);
    return [];
  }
};
