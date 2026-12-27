import { Compass } from "lucide-react";
import { TransitionLink } from "@/components/transition-link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/page-header";

export default function NotFound() {
  return (
    <div className="page pt-nav">
      <EmptyState
        className="pt-24 sm:pt-32"
        icon={Compass}
        title="Page Not Found"
        description="The link may be broken, or the page may have moved."
        action={
          <>
            <Button asChild>
              <TransitionLink to="/" vt="tab">
                Go to Discover
              </TransitionLink>
            </Button>
            <Button asChild variant="secondary">
              <TransitionLink to="/catalog" vt="tab">
                Browse Catalog
              </TransitionLink>
            </Button>
          </>
        }
      />
    </div>
  );
}
