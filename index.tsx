import { createFileRoute } from "@tanstack/react-router";
import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Envelope } from "@/components/surprise/Envelope";
import { Bouquet } from "@/components/surprise/Bouquet";
import { FallingPetals, FlowerBurst, flowerUrls, petalUrl } from "@/components/surprise/Flowers";
import { Intro, introImageUrl } from "@/components/surprise/Intro";
import { Letter } from "@/components/surprise/Letter";
import { MemoryVideo, PhotoSection } from "@/components/surprise/Memories";
import { SoftButton } from "@/components/surprise/SoftButton";
import { TimeTogether } from "@/components/surprise/TimeTogether";
import { surprise } from "@/content/surprise";
import { createMusicPlayer, type MusicPlayer } from "@/lib/music-player";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `A little something for ${surprise.herName}` },
      { name: "description", content: `A birthday surprise for ${surprise.herName}, with love.` },
      { property: "og:title", content: `A little something for ${surprise.herName}` },
      { property: "og:description", content: "Tap to open." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const sectionTitle = "mb-7 text-center font-script text-5xl text-rose-deep";

type Stage = "envelope" | "burst" | "intro" | "letter" | "bouquet" | "memories";

function Index() {
  const [stage, setStage] = useState<Stage>("envelope");
  const [run, setRun] = useState(0);
  const [ready, setReady] = useState(false);
  const [letterDone, setLetterDone] = useState(false);
  const [memoriesOpen, setMemoriesOpen] = useState(false);
  const [completedBooks, setCompletedBooks] = useState(0);
  const [musicOn, setMusicOn] = useState(true);
  const player = useRef<MusicPlayer | null>(null);
  const memoriesRef = useRef<HTMLElement | null>(null);
  const bookRefs = useRef<(HTMLElement | null)[]>([]);
  const afterBooksRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setReady(true);
    // Warm up the flower photos so the burst is instant on her tap.
    [...new Set(flowerUrls), petalUrl, introImageUrl].forEach((url) => {
      new Image().src = url;
    });
    return () => player.current?.stop();
  }, []);

  useEffect(() => {
    if (stage !== "burst") return;
    const id = window.setTimeout(() => setStage("intro"), 2700);
    return () => window.clearTimeout(id);
  }, [stage]);

  useEffect(() => {
    if (memoriesOpen) memoriesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [memoriesOpen]);

  useEffect(() => {
    if (!completedBooks || !memoriesOpen) return;
    const next = bookRefs.current[completedBooks] ?? afterBooksRef.current;
    next?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  }, [completedBooks, memoriesOpen]);

  const openEnvelope = () => {
    // Sound may only start from a tap, so the player is created right here.
    player.current ??= createMusicPlayer(
      [surprise.songs.first, surprise.songs.second],
      [undefined, surprise.songs.secondSkip],
    );
    player.current.resume();
    player.current.play(0);
    setMusicOn(true);
    setStage("burst");
  };

  const openMemories = () => {
    player.current?.play(1);
    setStage("memories");
    setMemoriesOpen(true);
  };

  const toggleMusic = () => {
    if (musicOn) player.current?.pause();
    else player.current?.resume();
    setMusicOn(!musicOn);
  };

  const replay = () => {
    player.current?.stop();
    window.scrollTo({ top: 0 });
    setLetterDone(false);
    setMemoriesOpen(false);
    setCompletedBooks(0);
    setStage("envelope");
    setRun((r) => r + 1);
  };

  const onLetterDone = useCallback(() => setLetterDone(true), []);
  const onVideoSound = useCallback((playing: boolean) => player.current?.duck(playing), []);

  const started = stage !== "envelope";

  return (
    <main data-ready={ready} className="relative min-h-dvh overflow-x-clip bg-blush">
      {(stage === "envelope" || stage === "burst") && (
        <Envelope key={run} herName={surprise.herName} opened={stage === "burst"} onOpen={openEnvelope} />
      )}

      {started && <FlowerBurst key={`burst-${run}`} />}
      {started && <FallingPetals key={`petals-${run}`} />}

      {started && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicOn ? "Pause music" : "Play music"}
          aria-pressed={!musicOn}
          className="soft-in fixed top-4 right-4 z-40 grid size-11 place-items-center rounded-full border border-primary/30 bg-card/80 text-rose-deep shadow-soft backdrop-blur-sm transition-colors duration-500 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
        >
          {musicOn ? <Volume2 className="size-4.5" aria-hidden="true" /> : <VolumeX className="size-4.5" aria-hidden="true" />}
        </button>
      )}

      {stage === "intro" && (
        <Intro
          herName={surprise.herName}
          date={surprise.birthdayDate}
          onContinue={() => {
            window.scrollTo({ top: 0 });
            setStage("letter");
          }}
        />
      )}

      {stage === "bouquet" && <Bouquet bouquet={surprise.bouquet} onContinue={openMemories} />}

      {(stage === "letter" || stage === "memories") && (
        <div className="stage-in relative z-10 mx-auto flex max-w-2xl flex-col items-center px-4 pt-20 pb-24 sm:px-6">
          {stage === "letter" && <>
          <Letter
            text={surprise.letter}
            signature={surprise.signature}
            name={surprise.yourName}
            onDone={onLetterDone}
          />

          {letterDone && !memoriesOpen && (
            <SoftButton onClick={() => {
              window.scrollTo({ top: 0 });
              setStage("bouquet");
            }} className="soft-in mt-12">
              Continue
            </SoftButton>
          )}
          </>}

          {memoriesOpen && (
            <section ref={memoriesRef} className="stage-in mt-16 w-full scroll-mt-10">
              <h2 className="mb-10 text-center font-script text-6xl text-rose-deep sm:text-7xl">
                Our memories
              </h2>
              <div className="flex flex-col gap-20">
                {surprise.photoSections.slice(0, completedBooks + 1).map((section, index) => (
                  <section key={section.title} aria-label={section.title} className="min-h-[calc(100dvh-5rem)] scroll-mt-10" ref={(el) => { bookRefs.current[index] = el; }}>
                    <h3 className={sectionTitle}>{section.title}</h3>
                    <PhotoSection section={section} onComplete={() => setCompletedBooks((count) => Math.max(count, index + 1))} />
                  </section>
                ))}

                {completedBooks >= surprise.photoSections.length && (
                <div ref={afterBooksRef} className="flex scroll-mt-10 flex-col gap-20">
                <section aria-label={surprise.videoTitle}>
                  <h3 className={sectionTitle}>{surprise.videoTitle}</h3>
                  <MemoryVideo video={surprise.video} onVideoSound={onVideoSound} />
                </section>

                <section aria-label={surprise.counterTitle}>
                  <h3 className={sectionTitle}>{surprise.counterTitle}</h3>
                  <TimeTogether since={surprise.togetherSince} />
                </section>
                </div>
                )}
              </div>

              {completedBooks >= surprise.photoSections.length && (
              <div className="mt-20 flex flex-col items-center gap-9 text-center">
                <span className="h-px w-16 bg-gold/70" />
                <p className="font-script text-5xl leading-tight text-rose-deep sm:text-6xl">
                  {surprise.closingLine}
                </p>
                <p className="font-script text-4xl text-rose-deep">{surprise.closingSignature}</p>
                <SoftButton onClick={replay}>Replay from the start</SoftButton>
              </div>
              )}
            </section>
          )}
        </div>
      )}
    </main>
  );
}
