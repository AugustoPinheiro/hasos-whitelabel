import { pricing } from "@/lib/config";
import { tracking } from "@/lib/marketing";
import { Track } from "@/components/Track";

type N = { id: string; status: string; withTrial?: boolean };

/**
 * Tells the ad platforms where each customer is in the funnel: sign-up, trial
 * started, paying. Each event fires once per browser (Track dedups), and only
 * when a pixel or Analytics is configured.
 */
export function FunnelTracks({ numbers = [], signupId }: { numbers?: N[]; signupId?: string }) {
  if (!tracking.metaPixelId && !tracking.gaId) return null;
  const price = pricing.numberCents / 100;
  return (
    <>
      {signupId ? <Track event="sign_up" id={signupId} /> : null}
      {numbers.map((n) =>
        n.status === "trial" ? <Track key={n.id} event="start_trial" id={n.id} value={0} />
        : n.status === "active" || n.status === "past_due" ? <Track key={n.id} event="subscribe" id={n.id} value={price} />
        : null,
      )}
    </>
  );
}
