# UI fonts

All three WOFF2 files are self-hosted and available offline.

| Asset | Original | Use | License |
| --- | --- | --- | --- |
| `chakra-petch-latin.woff2` | Chakra Petch Bold by Cadson Demak | Angular Latin display headings | [OFL](chakrapetch-OFL.txt) |
| `cyberedu-han.woff2` | Original CyberEdu Han lettering | Chinese home headline | [MIT](../../LICENSE) |
| `jetbrains-mono-latin.woff2` | JetBrains Mono, instantiated at weight 400 | Terminal labels and code | [OFL](jetbrainsmono-OFL.txt) |

The Latin fonts come from [Google Fonts at 29b4ec6](https://github.com/google/fonts/tree/29b4ec6df2522a8aee279414b78a07910b065874/ofl). Their original author and license metadata is preserved.

CyberEdu Han covers the nine characters in the Chinese homepage headline. The rest of the Chinese interface and long-form reading use system fonts. Edit the stroke coordinates in [build-headline.py](../../scripts/build-headline.py) and run `python scripts/build-headline.py` to rebuild this face offline.

Both authoring scripts use `fonttools[woff]`. Run `python scripts/build-ui-fonts.py` to rebuild the complete set, including the two Latin fonts downloaded from their pinned sources. The site itself has no font build step.
