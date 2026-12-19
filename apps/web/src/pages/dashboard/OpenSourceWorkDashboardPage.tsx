import { Link } from "react-router-dom";
import { ArrowLeft, Check, Code2, Plus, Users, X } from "lucide-react";
import {
  useDecideOpenSourceWorkPermission,
  useOpenSourceWorkDashboard,
} from "@/features/open-source-work/hooks";
import { StatCard } from "@/components/ui/StatCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function OpenSourceWorkDashboardPage() {
  const { data, isLoading, error } = useOpenSourceWorkDashboard();
  const decidePermission = useDecideOpenSourceWorkPermission();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-20 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-danger-soft bg-danger-soft/20 p-6 text-center text-danger">
        <p className="font-semibold">Failed to load Open Source Work dashboard.</p>
        <p className="mt-1 text-sm">Please refresh the page to try again.</p>
      </div>
    );
  }

  function decideRequest(workId: string, requesterId: string, decision: "approve" | "decline") {
    decidePermission.mutate({ workId, requesterId, decision });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Link
              to="/dashboard"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
              Open Source Work
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            See work published by your account and under-construction projects you own or have been
            assigned to.
          </p>
        </div>
        <Link to="/open-source-work">
          <Button size="sm">
            <Plus className="mr-1.5 h-4 w-4" />
            Post a project
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Your published works"
          value={data.publishedCount}
          hint="Published by this account"
          icon={Code2}
        />
        <StatCard
          label="Under-construction work"
          value={data.inProgressWorks.length}
          hint="Owned by you or shared with you"
          icon={Users}
        />
      </div>

      <section className="space-y-4" aria-labelledby="published-works-title">
        <div>
          <h2
            id="published-works-title"
            className="font-heading text-xl font-semibold text-foreground"
          >
            Your published work
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only work published by your account is listed here.
          </p>
        </div>
        {data.publishedWorks.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            Your account has no published work yet.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.publishedWorks.map((work) => (
              <article
                key={work.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    {work.title}
                  </h3>
                  <Badge tone="brand" size="sm">
                    Published
                  </Badge>
                </div>
                <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
                  {work.description}
                </p>
                {work.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {work.skills.map((skill) => (
                      <Badge key={skill} tone="neutral" size="sm">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
                <p className="mt-4 text-xs text-muted-foreground">
                  Published {new Date(work.createdAt).toLocaleDateString()}
                </p>
                {work.permissionRequests && work.permissionRequests.length > 0 && (
                  <div className="mt-4 rounded-xl border border-brand/20 bg-brand-soft/30 p-4">
                    <h4 className="text-sm font-semibold text-foreground">Permission requests</h4>
                    <div className="mt-3 space-y-4">
                      {work.permissionRequests.map((permissionRequest) => (
                        <div
                          key={permissionRequest.requester.id}
                          className="border-t border-border/70 pt-3 first:border-0 first:pt-0"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-foreground">
                                {permissionRequest.requester.fullName}
                              </p>
                              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                                {permissionRequest.message}
                              </p>
                              <p className="mt-2 text-xs text-muted-foreground">
                                Requested{" "}
                                {new Date(permissionRequest.requestedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge tone="warning" size="sm">
                              Pending
                            </Badge>
                          </div>
                          <div className="mt-3 flex flex-wrap justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={decidePermission.isPending}
                              onClick={() =>
                                decideRequest(work.id, permissionRequest.requester.id, "decline")
                              }
                            >
                              <X className="mr-1.5 h-4 w-4" />
                              Decline
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              loading={decidePermission.isPending}
                              disabled={decidePermission.isPending}
                              onClick={() =>
                                decideRequest(work.id, permissionRequest.requester.id, "approve")
                              }
                            >
                              <Check className="mr-1.5 h-4 w-4" />
                              Approve & assign
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {decidePermission.isError && (
                      <p className="mt-2 text-sm text-danger" role="alert">
                        {decidePermission.error.message}
                      </p>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4" aria-labelledby="in-progress-title">
        <div>
          <h2 id="in-progress-title" className="font-heading text-xl font-semibold text-foreground">
            Under construction
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only projects you own or have been assigned to appear here.
          </p>
        </div>
        {data.inProgressWorks.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            No under-construction work is available to this account.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.inProgressWorks.map((work) => (
              <article
                key={work.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg font-semibold text-foreground">
                      {work.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Owner: {work.creator.fullName}
                    </p>
                  </div>
                  <Badge tone="warning" size="sm">
                    Under construction
                  </Badge>
                </div>
                <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
                  {work.description}
                </p>
                <div className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-sm">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">Assigned worker:</span>
                  <span className="text-muted-foreground">
                    {work.worker?.fullName ?? work.collaborators?.[0]?.fullName ?? "Not specified"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
