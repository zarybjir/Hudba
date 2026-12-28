\version "2.24.0"
\header { title = "Pro dvě ruce" tagline = ##f }
\score { \new PianoStaff << \new Staff { \key f \major \time 4/4 \tempo "Zvolna" 4 = 72 a'4 bes' c''2 | f''8 e'' d'' c'' bes'4 a' | g'4. a'8 bes'4 r | f'1 | } \new Staff { \clef bass \key f \major f2 <a c'>2 | bes,2 f | c2 c4 r | <f, c>1 | } >> \layout {} }
