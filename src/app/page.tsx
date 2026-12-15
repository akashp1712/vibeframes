import { Topbar } from "@/components/layout/topbar";
import { Footer } from "@/components/layout/footer";
import { MotionRoom } from "@/components/landing/MotionRoom";
import { LocalSection } from "@/components/landing/local-section";

export const metadata = {
  title: "VibeFrames — Motion studio",
  description:
    "Screen a film, remix a cut and direct your next take locally with Claude Code or Codex.",
};

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Topbar />
      <main className="flex flex-1 flex-col items-center justify-center">
        <MotionRoom />
        <LocalSection />
      </main>
      <Footer />
    </div>
  );
}
