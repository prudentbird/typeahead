import { PlaceTypeahead } from "@/components/PlaceTypeahead";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center bg-background px-6 py-24 font-sans">
      <main className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold text-foreground">Place Typeahead</h1>
        <p className="text-sm text-muted-foreground">
          Search powered by the{" "}
          <a
            className="underline underline-offset-2"
            href="https://open-meteo.com/en/docs/geocoding-api"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open-Meteo Geocoding API
          </a>
          .<br />
          Built with love by{" "}
          <a
            href="https://prudentbird.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            Prudent Bird
          </a>
          .
          Source available on{" "}
          <a
            href="https://github.com/prudentbird/typeahead"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            Github
          </a>
          .
        </p>
        <PlaceTypeahead />
      </main>
    </div>
  );
}
