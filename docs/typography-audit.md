# Yugaantar typography audit

Chrome, yugaantar.org, 1440 × 850 and 390 × 850 CSS pixels. Computed values below use desktop / phone. All sampled styles were normal. The large festival wordmark is artwork. The text samples below it do not establish a font for that artwork.

Chrome’s platform font inspection reported Amarna on paragraph, button and footer samples and Jersey 10 on the card title. The label stack starts with digits, amarna, system-ui. The title stack starts with Jersey 10, Jersey 10 Fallback, digits. Neither digits nor the fallback alias establishes the rendered Latin family. The nav anchor probe returned no glyph run.

|Sample|Family|Weight|Size px|Tracking px|Line height px|Case|
|---|---|---|---|---|---|---|
|Hero presenter|Amarna|600|11 / 10|1.54 / 1.4|17.05 / 15.5|uppercase|
|Hero subtitle|Amarna|600|16.56 / 13|2.3184 / 1.82|25.668 / 20.15|uppercase|
|Navigation schedule|label stack|600|13 / collapsed|1.82|20.15|uppercase|
|Hero CTA|Amarna|600|13|1.82|20.15|uppercase|
|Display letter|Jersey 10|400|132.48 / 85.8|2.65 / 1.716|108.63 / 70.36|none|
|Card heading|Jersey 10|400|33.6|0.672|31.92|none|
|Timeline index|label stack|600|13|1.82|20.15|uppercase|
|Stat digit|Jersey 10|400|72 / 44|1.44 / .88|72 / 44|none|
|FAQ question|Jersey 10|400|28 / 24|.56 / .48|30.8 / 26.4|none|
|FAQ answer|Amarna|400|17 / 16|normal|27.625 / 26|none|
|Footer link|Amarna|400|14|normal|21.7|none|

SkillSwap retains the existing locally licensed Pixelify Sans 700 (CSS Pixel) and DM Sans 400/700 (CSS DM) as requested. The original wordmark uses offset colour layers. The labels use roughly 0.14em tracking. Typography is intentionally not an exact match.
