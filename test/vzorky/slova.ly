\version "2.24.0"
\header { title = "Zkouška z lesa" composer = "vlastní" tagline = ##f }
mel = \relative c' { \key g \major \time 3/4 \tempo 4 = 104 \partial 4 d4 | g4 b8( a) g4 | a2 d,4 | \repeat volta 2 { g8 a b4 c | b4. a8 g4 | \tuplet 3/2 { e8 fis g } a2~ | a4 fis d } \alternative { { g2 r4 } { g2. } } \bar "|." }
sl = \lyricmode { Pr -- ší ven -- ku, svě -- tlo ho -- ří v_dál -- ce, dou -- pě má -- me v_ho -- rách sny }
ak = \chordmode { \partial 4 s4 | g2. | d2:7 s4 | g2 c4 | g2. | e4:m d2 | s2. | g2. | g2. }
\score { << \new ChordNames \ak \new Staff \new Voice = "m" \mel \new Lyrics \lyricsto "m" \sl >> \layout {} }
