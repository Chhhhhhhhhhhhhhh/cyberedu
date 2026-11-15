# UI fonts

These small WOFF2 subsets are self-hosted and included in the offline shell.

| Asset | Original | Use | License |
| --- | --- | --- | --- |
| `chakra-petch-latin.woff2` | Chakra Petch Bold by Cadson Demak | Angular Latin display headings | [OFL](chakrapetch-OFL.txt) |
| `zcool-qingke-ui.woff2` | ZCOOL QingKe HuangYou by Zheng Qingke | Chinese display headings | [OFL](zcoolqingkehuangyou-OFL.txt) |
| `jetbrains-mono-latin.woff2` | JetBrains Mono, instantiated at weight 400 | Terminal labels and code | [OFL](jetbrainsmono-OFL.txt) |

Source: [Google Fonts at 29b4ec6](https://github.com/google/fonts/tree/29b4ec6df2522a8aee279414b78a07910b065874/ofl). Original author and license metadata is preserved. The Chinese font contains catalog/UI characters, not every Chinese glyph. Uncovered characters fall back to the regular sans-serif stack.

Rebuild after adding new Chinese **display** text with `python scripts/build-ui-fonts.py`. The optional authoring command needs `fonttools[woff]` and network access; the application has no font build step or runtime font dependency. Long-form reading uses the normal sans-serif stack.
