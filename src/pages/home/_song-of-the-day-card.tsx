import { useTranslation } from "react-i18next";
import type { GetLatestSongOfTheDayResponse } from "../../lib/api/public";
import SpotifyIcon from "../../lib/components/icons/spotify";
import Image from "../../lib/components/image/image";
import { safeExternalHref } from "../../lib/functions/external-link";

type Props = {
  song: GetLatestSongOfTheDayResponse["payload"];
};

const cardClassName =
  "group w-full max-h-full grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 p-2 bg-orange-500 text-black md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-4 lg:w-48 lg:max-h-none lg:flex lg:flex-col lg:gap-2 lg:p-4";

/**
 * Follows the Spotify design guidelines
 * (https://developer.spotify.com/documentation/design): nothing may cover,
 * crop, blur or animate the artwork, its corners are 4px (8px on large
 * devices), and the Spotify icon is always visible, at least 21px in size and
 * half its height away from everything else.
 */
export default function SongOfTheDayCard({ song }: Props) {
  const { t, i18n } = useTranslation();
  const spotifyHref = safeExternalHref(song.spotifyUrl);
  // The API picks the song by the day in Berlin, so the date has to match it.
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/Berlin",
  }).format(new Date(song.date));

  const content = (
    <>
      <p className="row-start-1 col-start-1 col-span-full text-lg/6 font-bold whitespace-nowrap lg:text-lg">
        {t("home:songOfTheDay.title")}
      </p>
      <p className="row-start-1 col-start-2 justify-self-end self-center text-xs md:col-start-3 lg:self-start lg:-mt-2">
        {date}
      </p>
      <Image
        className="row-start-2 col-start-1 size-24 rounded-sm md:size-32 lg:size-40 lg:rounded-lg"
        url={song.coverImage}
      />
      <div className="row-start-2 col-start-2 self-center min-w-0 normal-case lg:w-full">
        <p className="truncate text-lg/6 font-bold underline-offset-[0.2em] group-hover:underline md:text-2xl lg:text-xl lg:whitespace-normal lg:wrap-anywhere lg:line-clamp-3">
          {song.title}
        </p>
        <p className="truncate text-sm font-bold md:text-base lg:whitespace-normal lg:wrap-anywhere lg:line-clamp-2">
          {song.artist}
        </p>
        <p className="truncate text-xs font-light md:text-sm lg:whitespace-normal lg:wrap-anywhere lg:line-clamp-2">
          {song.album}
        </p>
      </div>
      <div className="row-start-3 col-span-full mt-2 flex items-center gap-3 text-xs whitespace-nowrap md:row-start-2 md:col-start-3 md:col-span-1 md:mt-0 md:self-end lg:mt-1 lg:self-start">
        <SpotifyIcon className="size-6 shrink-0 fill-current" />
        {spotifyHref && (
          <span className="underline-offset-[0.2em] group-hover:underline">
            {t("home:songOfTheDay.listenOnSpotify")}
          </span>
        )}
      </div>
    </>
  );

  return spotifyHref ? (
    <a
      className={cardClassName}
      href={spotifyHref}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  ) : (
    <div className={cardClassName}>{content}</div>
  );
}
