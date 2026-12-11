Press conference art and sounds. Files dropped in these folders are picked up by the build on their own.

journalists/  The journalists' faces (png, webp, jpg or svg), square, about 128x128 or bigger.
              m01.png, m02.png ... for men, w01.png, w02.png ... (or f01.png ...) for women. With more than 15 of
              either, raise LOOKS_PER_GENDER in utils/pressCorps.js so the new ones get used.
              The Journalist from the emails (now and then a freelancer at the conference) picks one of the women's
              faces and keeps it. A journalist.png here would give her a face of her own instead.
              Until a gender has icons, its journalists get a simple drawn placeholder (utils/pressAvatars.js).

sounds/       mp3, wav or ogg, named:
              photos          cameras going off, after each question (on Continue)
              bigApplause     the end, for a perfect 50 (falls back to applause)
              applause        the end, for 35 or more
              politeApplause  the end, for 15 to 34 (falls back to applause, played quieter)
              scatteredClaps  the end, for 1 to 14
              sniggering      the end, for nothing at all
              A clip that isn't there yet just doesn't play. Credit them in CREDITS.txt.
