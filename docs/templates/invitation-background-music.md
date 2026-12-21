# Invitation background music

The template registry owns each default soundtrack. A template without an approved source renders silently. Studio saves the optional `music.enabled` boolean in the existing versioned draft. Setting it to off removes the audio element and its control. Older invitations use the template default. Drafts accept neither track IDs nor audio URLs. The guest projection exposes only this boolean.

## The Olive Letter

The Olive Letter plays the supplied Red Velvet MP3 from `public/media/soundtracks/the-terrace-red-velvet.mp3`. Playback starts from the guest’s envelope-opening click. The playback control appears alongside the invitation, and embedded Studio previews stay silent.

## Private Scribbled With Love review

Keep the supplied Iktara excerpt, derivative audio and recordings outside the repository. It is for private development and playback testing. Commercial rights are unconfirmed.

Create a working copy outside the repository. For this supplied 44.1 kHz stereo MP3, AAC-LC at about 112 kbps with the index at the start gave a smaller file while retaining the channels and sample rate.

```sh
ffmpeg -i /absolute/private/source.mp3 -map 0:a:0 -map_metadata -1 \
  -map_chapters -1 -vn -c:a aac -b:a 112k -movflags +faststart \
  /absolute/private/review.m4a
YUGMA_LOCAL_INVITATION_AUDIO=/absolute/private/review.m4a \
  npm run dev -- --hostname 127.0.0.1 --port 3491
```

Open `http://127.0.0.1:3491/demo/scribbled-with-love`. The file server accepts a local absolute `.m4a` path and loopback requests in development only. Keep the server bound to loopback. A production build ignores this path and denies the media route. The app applies the approximately 1.5-second fade on browsers that permit programmatic media volume. Devices with system-only volume controls use the device volume. When autoplay is blocked, the first trusted tap, click or Enter/Space activation can start playback. A deliberate pause stays in effect through scrolling and sample edits.

To activate a future soundtrack, obtain and record the necessary rights for the intended use and distribution, provision the approved same-origin media asset, and register its path under `/media/soundtracks/`. Apply `20261202010000_invitation_music_preference.sql` through the normal reviewed migration process so published invitations respect the Studio preference. Verify production media permissions, device behavior and performance in authorised staging. The local review path does not confer rights or enable hosted publication.

## Under the Same Sky

The 48-second loop in `public/media/soundtracks/under-the-same-sky.mp3` was composed and synthesized for Yugma from oscillators with no third-party recordings or samples. It starts only on the guest’s music button. Studio can remove it via the standard music preference. Embedded previews are silent.
