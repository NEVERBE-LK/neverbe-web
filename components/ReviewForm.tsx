import React, { useState, useEffect } from "react";
import { Modal } from "antd";
import Spinner from "./Spinner";
import { IoStar, IoStarOutline, IoCloseOutline } from "react-icons/io5";
import axiosInstance from "@/actions/axiosInstance";
import { getGuestId, getSavedCheckoutProfile } from "@/utils/guestSession";
import toast from "react-hot-toast";

interface ReviewFormProps {
  productId?: string;
  onSuccess: () => void;
  onCancel: () => void;
  open: boolean;
}

const ReviewForm = ({
  productId,
  onSuccess,
  onCancel,
  open,
}: ReviewFormProps) => {
  const [rating, setRating] = useState<number>(5);
  const [reviewerName, setReviewerName] = useState<string>("");
  const [orderId, setOrderId] = useState<string>("");
  const [reviewText, setReviewText] = useState<string>("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      const profile = getSavedCheckoutProfile();
      const defaultName = [profile?.first_name, profile?.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();
      setRating(5);
      setReviewerName(defaultName);
      setOrderId("");
      setReviewText("");
      setFiles([]);
    }
  }, [open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      const validFiles = selectedFiles.filter((file) => {
        const isLt5M = file.size / 1024 / 1024 < 5;
        if (!isLt5M) {
          toast.error(`${file.name} is larger than 5MB!`);
        }
        return isLt5M;
      });
      setFiles((prev) => [...prev, ...validFiles].slice(0, 5));
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!reviewText.trim()) {
      toast.error("Please write a review");
      return;
    }

    setLoading(true);
    try {
      const guestId = getGuestId();
      const formData = new FormData();

      const payload = {
        rating,
        review: reviewText.trim(),
        userName: reviewerName.trim(),
        ...(orderId.trim() && { orderId: orderId.trim() }),
        guestId,
        ...(productId && { itemId: productId }),
      };

      formData.append("data", JSON.stringify(payload));
      files.forEach((file) => {
        formData.append("images", file);
      });

      await axiosInstance.post("/web/reviews", formData, {
        headers: guestId ? { "X-Guest-Id": guestId } : undefined,
      });
      toast.success("Review submitted! It will appear once approved.");
      onSuccess();
    } catch (error: any) {
      console.error("Failed to submit review", error);
      toast.error(error.response?.data?.error || "Failed to submit review");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onCancel}
      footer={null}
      title="Your take. Your words."
      centered
      rootClassName="commerce-modal commerce-review-dialog"
    >
      <form onSubmit={handleSubmit} className="commerce-form">
        <div>
          <p className="commerce-muted">How was your experience?</p>
          <div
            className="commerce-review-rating"
            role="group"
            aria-label="Choose rating"
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                aria-pressed={rating === value}
                onClick={() => setRating(value)}
              >
                {value <= rating ? (
                  <IoStar size={28} />
                ) : (
                  <IoStarOutline size={28} />
                )}
              </button>
            ))}
          </div>
        </div>
        <label>
          Your name
          <input
            type="text"
            value={reviewerName}
            onChange={(event) => setReviewerName(event.target.value)}
            required
            maxLength={80}
            placeholder="e.g. Kasun Perera"
          />
        </label>
        <label>
          Order ID (optional)
          <input
            type="text"
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            maxLength={64}
            placeholder="e.g. ORD-261204123456"
          />
        </label>
        <label>
          Your review
          <textarea
            value={reviewText}
            onChange={(event) => setReviewText(event.target.value)}
            rows={5}
            required
            placeholder="Tell us about the fit, comfort, or your experience."
          />
        </label>
        <label className="commerce-review-upload">
          Add photos (optional)
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
          />
          <small>Up to 5 images, 5 MB each.</small>
        </label>
        {files.length > 0 && (
          <div className="commerce-review-files">
            {files.map((file, index) => (
              <button
                type="button"
                key={`${file.name}-${index}`}
                onClick={() => removeFile(index)}
                aria-label={`Remove ${file.name}`}
              >
                {file.name}
                <IoCloseOutline size={14} />
              </button>
            ))}
          </div>
        )}
        <button type="submit" className="commerce-primary" disabled={loading}>
          {loading ? <Spinner /> : "Submit review"}
        </button>
      </form>
    </Modal>
  );
};
export default ReviewForm;
