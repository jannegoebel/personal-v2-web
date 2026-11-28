import { useMemo } from "react";
import type { GetUserProfileImagesResponse } from "../lib/api/public";
import GithubIcon from "../lib/components/icons/github";
import HeartArrowIcon from "../lib/components/icons/heart-arrow";
import LinkedInIcon from "../lib/components/icons/linked-in";
import MailIcon from "../lib/components/icons/mail";
import SpotifyIcon from "../lib/components/icons/spotify";
import Image from "../lib/components/image/image";
import CenteredPage from "../lib/components/pages/centered-page/centered-page";
import {
  gitHubHref,
  linkedInHref,
  spotifyHref,
} from "../lib/functions/search-engine-optimization";

function getRandomProfileImage(profileImages: ProfileImages) {
  const random = Math.floor(Math.random() * profileImages.length);
  return profileImages.at(random);
}

type ProfileImages = GetUserProfileImagesResponse["payload"];
type Props = {
  profileImages: ProfileImages;
};

export default function Contact({ profileImages }: Props) {
  const profileImage = useMemo(
    () => getRandomProfileImage(profileImages),
    [profileImages],
  );

  return (
    <CenteredPage>
      <div className="grid place-items-center gap-y-8">
        {profileImages.length > 0 && (
          <Image
            className="size-40 md:size-60 rounded-full border-2 border-black dark:border-white"
            classNameImage="object-cover"
            url={profileImage}
          />
        )}
        <div className="relative grid grid-cols-[auto_auto_auto_auto] gap-x-4">
          <a
            href="mailto:info@jannegoebel.de"
            target="_blank"
            rel="noopener noreferrer"
          >
            <MailIcon className="size-14 md:size-20 fill-black dark:fill-white hover:fill-orange-500 dark:hover:fill-orange-500" />
          </a>
          <a href={linkedInHref} target="_blank" rel="me">
            <LinkedInIcon className="size-14 md:size-20 fill-black dark:fill-white hover:fill-orange-500 dark:hover:fill-orange-500" />
          </a>
          <a href={gitHubHref} target="_blank" rel="me">
            <GithubIcon className="size-14 md:size-20 fill-black dark:fill-white hover:fill-orange-500 dark:hover:fill-orange-500" />
          </a>
          <a href={spotifyHref} target="_blank" rel="me">
            <SpotifyIcon className="size-14 md:size-20 fill-black dark:fill-white hover:fill-orange-500 dark:hover:fill-orange-500" />
          </a>

          {/** Hidden link to a FUTURE "https://date.jannegoebel.de" dating to be developed */}
          <a
            href="https://dashboard.jannegoebel.de"
            target="_blank"
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-y-0 left-full ml-4 w-14 md:w-20"
          >
            <HeartArrowIcon className="size-14 md:size-20 fill-white dark:fill-black hover:fill-orange-500 dark:hover:fill-orange-500" />
          </a>
        </div>
      </div>
    </CenteredPage>
  );
}
