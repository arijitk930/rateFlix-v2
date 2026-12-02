"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CreateReviewSchema, type CreateReviewInput, type Review } from "@rateflix/shared";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormError } from "@/components/form/field";
import { SpoilerText } from "@/components/review/spoiler-text";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SpoilerHint } from "@/features/ai/spoiler-hint";
import { useCreateReview, useDeleteReview, useUpdateReview } from "@/features/social/hooks";
import { ApiRequestError } from "@/lib/api/errors";

/**
 * Your review of this film: shown read-only once published, with edit and
 * delete; or a form when writing or editing.
 */
export function ReviewEditor({
  movieId,
  review,
  onDone,
}: {
  movieId: number;
  review: Review | null;
  onDone: () => void;
}) {
  const [editing, setEditing] = useState(!review);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useDeleteReview(movieId);

  if (review && !editing) {
    return (
      <div className="border-border space-y-3 border-t pt-5">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Your review</h3>
          <div className="flex gap-1 text-sm">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="hover:bg-muted rounded-full px-3 py-1"
            >
              Edit
            </button>
            {confirmDelete ? (
              <button
                type="button"
                onClick={() => remove.mutate(review.id, { onSuccess: onDone })}
                className="bg-destructive/15 text-destructive rounded-full px-3 py-1"
              >
                Delete for good
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-full px-3 py-1"
              >
                Delete
              </button>
            )}
          </div>
        </div>
        <SpoilerText body={review.body} hasSpoilers={false} />
      </div>
    );
  }

  return (
    <ReviewForm
      movieId={movieId}
      review={review}
      onDone={() => {
        setEditing(false);
        onDone();
      }}
    />
  );
}

function ReviewForm({
  movieId,
  review,
  onDone,
}: {
  movieId: number;
  review: Review | null;
  onDone: () => void;
}) {
  const create = useCreateReview(movieId);
  const update = useUpdateReview(movieId, review?.id ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateReviewInput>({
    resolver: zodResolver(CreateReviewSchema),
    defaultValues: { body: review?.body ?? "", hasSpoilers: review?.hasSpoilers ?? false },
  });
  const body = useWatch({ control: form.control, name: "body" }) ?? "";
  const hasSpoilers = useWatch({ control: form.control, name: "hasSpoilers" }) ?? false;
  const pending = create.isPending || update.isPending;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    const mutation = review ? update : create;
    mutation.mutate(values, {
      onSuccess: onDone,
      onError: (error) =>
        setFormError(
          error instanceof ApiRequestError
            ? error.message
            : "Couldn't save your review. Try again.",
        ),
    });
  });

  return (
    <motion.form
      onSubmit={onSubmit}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="border-border space-y-3 overflow-hidden border-t pt-5"
      noValidate
    >
      <label htmlFor="review-body" className="font-medium">
        {review ? "Edit your review" : "Your review"}
      </label>
      <Textarea
        id="review-body"
        rows={6}
        autoFocus
        placeholder="What worked, what didn't, who should watch it?"
        className="bg-background/60 min-h-36 rounded-xl text-base leading-relaxed"
        aria-invalid={Boolean(form.formState.errors.body)}
        {...form.register("body")}
      />
      <AnimatePresence>
        {form.formState.errors.body && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-destructive text-sm"
          >
            {form.formState.errors.body.message}
          </motion.p>
        )}
      </AnimatePresence>
      <FormError message={formError} />
      <SpoilerHint
        movieId={movieId}
        body={body}
        flagged={hasSpoilers}
        onFlag={() => form.setValue("hasSpoilers", true, { shouldDirty: true })}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="text-muted-foreground flex items-center gap-2 text-sm">
          <Controller
            control={form.control}
            name="hasSpoilers"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          Contains spoilers
        </label>
        <div className="flex items-center gap-3">
          <span className="tabular text-muted-foreground text-xs">{body.trim().length} / 5000</span>
          <button
            type="button"
            onClick={onDone}
            className="text-muted-foreground hover:text-foreground rounded-full px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="bg-foreground text-background h-10 rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.02] disabled:opacity-60"
          >
            {pending ? "Saving…" : review ? "Save changes" : "Publish review"}
          </button>
        </div>
      </div>
    </motion.form>
  );
}
