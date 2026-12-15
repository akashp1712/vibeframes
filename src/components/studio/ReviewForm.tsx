import { RUBRIC, type Proof, type Review } from "@/quality/policy";

export function ReviewForm({
  proof,
  onReview,
  seek,
}: {
  proof: Proof;
  onReview: (value: Review | undefined) => void;
  seek: (frame: number) => void;
}) {
  return (
    <details className="review-editor">
      <summary>Review in Studio</summary>
      <form
        onInput={() => onReview(undefined)}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const scores = Object.fromEntries(
            Object.keys(RUBRIC).map((key) => [key, Number(data.get(key))]),
          ) as Review["scores"];
          onReview({
            fingerprint: proof.fingerprint,
            reviewer: String(data.get("reviewer")).trim(),
            watchedWithSound: true,
            scores,
            shots: proof.shots.map(({ id }, i) => ({
              id,
              frame: Number(data.get("frame" + i)),
              score: Number(data.get("shot" + i)),
              note: String(data.get("note" + i)).trim(),
            })),
            blockers: String(data.get("blockers"))
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
          });
          event.currentTarget.closest("details")?.removeAttribute("open");
          event.currentTarget.closest("aside")?.scrollTo(0, 0);
        }}
      >
        <p>
          Watch the whole cut with sound. Score each shot and discipline out of 100. The lowest
          score counts.
        </p>
        <label>
          Reviewer
          <input name="reviewer" required minLength={2} maxLength={120} autoComplete="name" />
        </label>
        {proof.shots.map(({ id, from, durationInFrames }, i) => (
          <fieldset key={id}>
            <legend>
              <button type="button" onClick={() => seek(from + Math.floor(durationInFrames / 2))}>
                View shot {i + 1} · {id}
              </button>
            </legend>
            <div className="review-pair">
              <label>
                Frame
                <input
                  type="number"
                  required
                  name={"frame" + i}
                  min={from}
                  max={from + durationInFrames - 1}
                  defaultValue={from + Math.floor(durationInFrames / 2)}
                  onChange={(e) => {
                    if (e.target.validity.valid) seek(e.target.valueAsNumber);
                  }}
                />
              </label>
              <label>
                Score
                <input type="number" required name={"shot" + i} step="any" min={0} max={100} />
              </label>
            </div>
            <label>
              Frame observation
              <textarea
                placeholder="What works or needs a change?"
                required
                minLength={12}
                maxLength={1000}
                name={"note" + i}
              />
            </label>
          </fieldset>
        ))}
        {Object.entries(RUBRIC).map(([key, prompt]) => (
          <label className="review-grade" key={key}>
            <span>
              <b>{key}</b> {prompt}
            </span>
            <input
              name={key}
              aria-label={key}
              type="number"
              required
              min={0}
              max={100}
              step="any"
            />
          </label>
        ))}
        <label>
          Unresolved issues
          <textarea name="blockers" placeholder="One per line, if any" />
        </label>
        <label className="review-attest">
          <input type="checkbox" required /> I watched this cut in full with sound.
        </label>
        <button type="submit" className="master">
          Check review
        </button>
      </form>
    </details>
  );
}
