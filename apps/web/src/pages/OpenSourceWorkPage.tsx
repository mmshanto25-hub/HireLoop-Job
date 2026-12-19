import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  MessageSquare,
  Plus,
  UserPlus,
  Video,
} from "lucide-react";
import { OPEN_SOURCE_CURRENCIES, type OpenSourceWorkMedia } from "@hireloop/shared";
import { Button, Input, Textarea } from "@/components/ui";
import { Avatar } from "@/components/ui/Avatar";
import { useCurrentUser } from "@/features/auth/hooks";
import { useStartOpenSourceWorkConversation } from "@/features/messages/hooks";
import {
  useCreateOpenSourceWork,
  useOpenSourceWork,
  useRequestOpenSourceWorkPermission,
} from "@/features/open-source-work/hooks";

function WorkMediaCarousel({ title, media }: { title: string; media: OpenSourceWorkMedia[] }) {
  const mediaTrackRef = useRef<HTMLDivElement>(null);

  function slideMedia(direction: -1 | 1) {
    const track = mediaTrackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="group relative">
      <div
        ref={mediaTrackRef}
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth"
        aria-label={`${title} images and videos`}
        aria-roledescription="carousel"
        tabIndex={0}
        style={{ scrollbarWidth: "none" }}
      >
        {media.map((item, index) => (
          <div
            key={item.url}
            className="w-full shrink-0 snap-start lg:w-[calc(33.333%_-_0.333rem)]"
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${media.length}`}
          >
            {item.type === "video" ? (
              <video
                src={item.url}
                controls
                preload="metadata"
                className="h-64 w-full bg-black object-contain sm:h-72"
              />
            ) : (
              <img
                src={item.url}
                alt={`Media ${index + 1} for ${title}`}
                loading="lazy"
                className="h-64 w-full object-cover sm:h-72"
              />
            )}
          </div>
        ))}
      </div>
      {media.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => slideMedia(-1)}
            aria-label={`Previous media for ${title}`}
            className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur transition hover:bg-background focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => slideMedia(1)}
            aria-label={`Next media for ${title}`}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur transition hover:bg-background focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

export function OpenSourceWorkPage() {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const workQuery = useOpenSourceWork();
  const createWork = useCreateOpenSourceWork();
  const requestPermission = useRequestOpenSourceWorkPermission();
  const startConversation = useStartOpenSourceWorkConversation();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState<(typeof OPEN_SOURCE_CURRENCIES)[number]>("USD");
  const [media, setMedia] = useState<File[]>([]);
  const [mediaError, setMediaError] = useState("");
  const [messageByWork, setMessageByWork] = useState<Record<string, string>>({});
  const [permissionRequestSentByWork, setPermissionRequestSentByWork] = useState<
    Record<string, boolean>
  >({});
  const [createSuccessMessage, setCreateSuccessMessage] = useState("");

  async function submitWork(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createWork.mutate(
      {
        input: {
          title: title.trim(),
          description: description.trim(),
          skills: skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
          budget: budget ? Number(budget) : null,
          currency,
        },
        files: media,
      },
      {
        onSuccess: () => {
          setTitle("");
          setDescription("");
          setSkills("");
          setBudget("");
          setMedia([]);
          setMediaError("");
          setFormOpen(false);
          setCreateSuccessMessage("Your work has been published.");
        },
      },
    );
  }

  function requestWorkPermission(workId: string) {
    if (!user) {
      navigate("/login");
      return;
    }
    const message = (messageByWork[workId] ?? "").trim();
    if (!message) return;
    requestPermission.mutate(
      { workId, message },
      {
        onSuccess: () =>
          setPermissionRequestSentByWork((previous) => ({ ...previous, [workId]: true })),
      },
    );
  }

  function messagePoster(workId: string) {
    if (!user) {
      navigate("/login");
      return;
    }
    const message = (messageByWork[workId] ?? "").trim();
    if (!message) return;
    startConversation.mutate(
      { workId, message },
      {
        onSuccess: ({ conversationId }) =>
          navigate(`/messages?conversationId=${encodeURIComponent(conversationId)}`),
      },
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-10 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 md:pb-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">
            Community projects
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold text-foreground sm:text-4xl">
            Open Source Work
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Share a project, find collaborators, and discuss scope or pricing directly in your
            inbox. Every account role can post and contribute.
          </p>
        </div>
        {user ? (
          <Button
            type="button"
            onClick={() => {
              setFormOpen((open) => !open);
              setCreateSuccessMessage("");
            }}
          >
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            {formOpen ? "Close form" : "Post a project"}
          </Button>
        ) : (
          <Link
            to="/login"
            className="inline-flex h-10 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-brand-foreground"
          >
            Sign in to post
          </Link>
        )}
      </div>

      {formOpen && (
        <form
          onSubmit={submitWork}
          className="mt-8 grid gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <h2 className="font-heading text-xl font-semibold text-foreground">Create a work post</h2>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Project title
            <Input
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Description and scope
            <Textarea
              required
              minLength={20}
              maxLength={10000}
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-foreground">
            Skills (comma separated)
            <Input
              value={skills}
              onChange={(event) => setSkills(event.target.value)}
              placeholder="React, Node.js, UI design"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
            <label className="grid gap-1.5 text-sm font-medium text-foreground">
              Suggested price (optional; negotiable in messages)
              <Input
                type="number"
                min="0"
                step="0.01"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="No fixed price"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium text-foreground">
              Currency
              <select
                value={currency}
                onChange={(event) => setCurrency(event.target.value as typeof currency)}
                className="h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground"
              >
                {OPEN_SOURCE_CURRENCIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="grid gap-2 text-sm font-medium text-foreground">
            Images or videos (up to 6 files, 50 MB each)
            <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <Video className="h-4 w-4" aria-hidden="true" />
              Stored in a separate Cloudinary folder for this post.
            </span>
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
              multiple
              onChange={(event) => {
                const selected = Array.from(event.target.files ?? []);
                if (selected.length > 6) {
                  setMediaError("Choose no more than 6 files.");
                  setMedia([]);
                } else if (selected.some((file) => file.size > 50 * 1024 * 1024)) {
                  setMediaError("Each image or video must be 50 MB or smaller.");
                  setMedia([]);
                } else {
                  setMediaError("");
                  setMedia(selected);
                }
              }}
            />
            {media.length > 0 && (
              <span className="text-xs text-muted-foreground">{media.length} file(s) selected</span>
            )}
          </label>
          {mediaError && (
            <p className="text-sm text-danger" role="alert">
              {mediaError}
            </p>
          )}
          {createWork.isError && (
            <p className="text-sm text-danger" role="alert">
              {createWork.error.message}
            </p>
          )}
          <div className="flex justify-end">
            <Button
              type="submit"
              loading={createWork.isPending}
              disabled={createWork.isPending || Boolean(mediaError)}
            >
              Publish project
            </Button>
          </div>
        </form>
      )}

      {createSuccessMessage && (
        <p
          className="mt-4 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success"
          role="status"
        >
          {createSuccessMessage}{" "}
          <Link to="/dashboard/open-source-work" className="font-semibold underline">
            View your dashboard
          </Link>
        </p>
      )}

      <section className="mt-8 space-y-5" aria-label="Open Source Work posts">
        {workQuery.isPending ? (
          <p className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            Loading community projects...
          </p>
        ) : workQuery.isError ? (
          <p
            className="rounded-xl border border-danger/30 bg-surface p-8 text-center text-sm text-danger"
            role="alert"
          >
            {workQuery.error.message || "Could not load projects."}
          </p>
        ) : workQuery.data.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            No projects yet. Be the first to post one.
          </p>
        ) : (
          workQuery.data.map((work) => (
            <article
              key={work.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
            >
              {work.media.length > 0 && <WorkMediaCarousel title={work.title} media={work.media} />}
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-foreground">{work.title}</h2>
                    <div className="mt-2 flex items-center gap-2">
                      <Avatar name={work.creator.fullName} src={work.creator.avatarUrl} size="sm" />
                      <p className="text-xs text-muted-foreground">
                        Posted by {work.creator.fullName} ·{" "}
                        {new Date(work.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-text">
                    {work.budget == null
                      ? "Price negotiable"
                      : `${work.currency} ${work.budget.toLocaleString()}`}
                  </span>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {work.description}
                </p>
                {work.skills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {work.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-border px-2.5 py-1 text-xs text-foreground"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                {user?.id !== work.creator.id && (
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={messageByWork[work.id] ?? ""}
                      onChange={(event) =>
                        setMessageByWork((previous) => ({
                          ...previous,
                          [work.id]: event.target.value,
                        }))
                      }
                      maxLength={2000}
                      placeholder={
                        work.budget == null
                          ? "Introduce yourself or explain why you want to work on this..."
                          : "Explain why you want to work on this..."
                      }
                      aria-label={`Message or request permission for ${work.title}`}
                    />
                    <Button
                      type="button"
                      disabled={!messageByWork[work.id]?.trim() || startConversation.isPending}
                      loading={startConversation.isPending}
                      onClick={() => messagePoster(work.id)}
                      className="shrink-0"
                    >
                      <MessageSquare className="mr-2 h-4 w-4" aria-hidden="true" />
                      Message to negotiate
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        !messageByWork[work.id]?.trim() ||
                        permissionRequestSentByWork[work.id] ||
                        requestPermission.isPending
                      }
                      loading={requestPermission.isPending}
                      onClick={() => requestWorkPermission(work.id)}
                      className="shrink-0"
                    >
                      <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
                      {permissionRequestSentByWork[work.id] ? "Request sent" : "Request permission"}
                    </Button>
                  </div>
                )}
                {work.pendingPermissionRequestsCount !== undefined &&
                  work.pendingPermissionRequestsCount > 0 &&
                  user?.id !== work.creator.id && (
                    <p className="mt-2 text-sm text-muted-foreground" role="status">
                      {work.pendingPermissionRequestsCount} permission request
                      {work.pendingPermissionRequestsCount === 1 ? "" : "s"} awaiting the owner's
                      decision.
                    </p>
                  )}
                {requestPermission.isError && (
                  <p className="mt-2 text-sm text-danger" role="alert">
                    {requestPermission.error.message}
                  </p>
                )}
                {startConversation.isError && (
                  <p className="mt-2 text-sm text-danger" role="alert">
                    {startConversation.error.message}
                  </p>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
