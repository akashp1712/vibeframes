import { LocalDirector } from "@/components/local/LocalDirector";

export function LocalSection() {
  return (
    <section id="local" className="vf-workbench">
      <div>
        <h2>
          Your studio.
          <br />
          <em>Your terminal.</em>
        </h2>
        <p>
          Open the featured film in Claude Code or Codex. Give it an edit note, inspect the take,
          and export an MP4 on your machine.
        </p>
        <details>
          <summary>Set up a local checkout</summary>
          <p>
            Install Node 22.18 or newer, pnpm, and your preferred coding CLI. From the project
            directory run <code>pnpm install</code>. For browser previews, run <code>pnpm dev</code>{" "}
            in a second terminal.
          </p>
          <a href="https://github.com/akashp1712/vibeframes">Get the source ↗</a>
        </details>
      </div>
      <LocalDirector />
    </section>
  );
}
