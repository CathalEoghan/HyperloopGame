Press conference art and sounds. Files dropped in these folders are picked up by the build on their own.

journalists/  The journalists' faces (png, webp, jpg or svg), square, about 128x128 or bigger.
              m01.png, m02.png ... for men, f01.png, f02.png ... for women (up to 30 each is used: m01-m30, f01-f30).
              journalist.png is the Journalist from the emails, who now and then turns up as a freelancer.
              Until a gender has icons, its journalists get a simple drawn placeholder (utils/pressAvatars.js).

sounds/       mp3, wav or ogg, named:
              photos          cameras going off, after each question (on Continue)
              bigApplause     the end, for a perfect 50 (falls back to applause)
              applause        the end, for 35 or more
              politeApplause  the end, for 15 to 34 (falls back to applause, played quieter)
              scatteredClaps  the end, for 1 to 14
              sniggering      the end, for nothing at all
              A clip that isn't there yet just doesn't play. Credit them in CREDITS.txt.
