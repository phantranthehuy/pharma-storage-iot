% ============================================================
% bkpresentation.cls
% Custom Beamer class for HCMUT presentation / thesis defense
%
% Usage: \documentclass[<options>]{bkpresentation}
%   Options are forwarded to beamer (e.g. handout, notes)
%   Default aspect ratio: 16:9
% ============================================================
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{bkpresentation}[2024/01/01 HCMUT BK Presentation Class]

% --- Forward all user options to beamer ---
\DeclareOption*{\PassOptionsToClass{\CurrentOption}{beamer}}
\ProcessOptions\relax
\LoadClass[aspectratio=169]{beamer}

% ============================================================
% THEME & COLORS
% ============================================================
\usetheme{Madrid}
\usefonttheme{structurebold}
\usefonttheme[onlymath]{serif}

\definecolor{BKTemplate}{rgb}{0.11765, 0.30588, 0.47451}
\usecolortheme[named=BKTemplate]{structure}
\setbeamercolor{title}{fg=BKTemplate, bg=}
\setbeamertemplate{caption}[numbered]

% ============================================================
% TYPOGRAPHY
% ============================================================
\RequirePackage{iftex}
\ifPDFTeX
  \RequirePackage[T5,T1]{fontenc}
  \RequirePackage[utf8]{inputenc}
  \RequirePackage[vietnamese,english]{babel}
  \RequirePackage{vntex}
\else
  \RequirePackage{fontspec}
  \defaultfontfeatures{Ligatures=TeX}
  \setmainfont{Latin Modern Roman}
  \setsansfont{Latin Modern Sans}
  \setmonofont{Latin Modern Mono}
\fi
\RequirePackage{microtype}

% ============================================================
% MATH
% ============================================================
\RequirePackage{amsmath}
\RequirePackage{amsfonts}
\RequirePackage{mathtools}
\IfFileExists{dsfont.sty}{\RequirePackage{dsfont}}{}
\IfFileExists{stmaryrd.sty}{\RequirePackage{stmaryrd}}{}
\IfFileExists{nicefrac.sty}{\RequirePackage{nicefrac}}{}

% ============================================================
% GRAPHICS & FIGURES
% ============================================================
\RequirePackage{graphicx}
\RequirePackage{tikz}
\IfFileExists{pgfplots.sty}{\RequirePackage{pgfplots}\pgfplotsset{compat=1.18}}{}
\IfFileExists{subcaption.sty}{\RequirePackage{subcaption}}{}
\RequirePackage{xcolor}
\RequirePackage{colortbl}

% ============================================================
% TABLES
% ============================================================
\RequirePackage{booktabs}
\IfFileExists{diagbox.sty}{\RequirePackage{diagbox}}{}
\RequirePackage{multicol}

% ============================================================
% ALGORITHMS
% ============================================================
\IfFileExists{algorithm2e.sty}{\RequirePackage[linesnumbered, ruled]{algorithm2e}}{}

% ============================================================
% MISC
% ============================================================
\RequirePackage{url}
\IfFileExists{comment.sty}{\RequirePackage{comment}}{}
\IfFileExists{forest.sty}{\RequirePackage{forest}}{}
\IfFileExists{natbib.sty}{\RequirePackage{natbib}\bibliographystyle{plainnat}}{}

% ============================================================
% CUSTOM COMMANDS
% ============================================================
\renewcommand{\footnotesize}{\tiny}
\newcommand{\mathbi}[1]{\boldsymbol{#1}}
\newtheorem{proposition}{Proposition}
\newcommand{\BKImgSingleW}{0.82\textwidth}
\newcommand{\BKImgSingleH}{0.6\textheight}
\newcommand{\BKImgTallH}{0.60\textheight}
\newcommand{\BKImgPairH}{0.8\textheight}
\newcommand{\BKImgQRH}{0.6\textheight}
\newcommand{\bkimagebox}[2][\BKImgSingleW]{%
  \begingroup
    \setlength{\fboxrule}{0.6pt}%
    \setlength{\fboxsep}{1pt}%
    \fcolorbox{BKTemplate}{white}{\includegraphics[width=\dimexpr#1-2\fboxrule-2\fboxsep\relax]{#2}}%
  \endgroup
}
\newcommand{\bkimageboxwh}[3]{%
  \begingroup
    \setlength{\fboxrule}{0.6pt}%
    \setlength{\fboxsep}{1pt}%
    \fcolorbox{BKTemplate}{white}{\includegraphics[width=\dimexpr#1-2\fboxrule-2\fboxsep\relax,height=\dimexpr#2-2\fboxrule-2\fboxsep\relax,keepaspectratio]{#3}}%
  \endgroup
}
\newcommand{\bkimageboxh}[2]{%
  \begingroup
    \setlength{\fboxrule}{0.6pt}%
    \setlength{\fboxsep}{1pt}%
    \fcolorbox{BKTemplate}{white}{\includegraphics[height=\dimexpr#1-2\fboxrule-2\fboxsep\relax]{#2}}%
  \endgroup
}

% ============================================================
% BACKGROUNDS
%   \setfrontbackground  — dùng cho trang bìa
%   \setmainbackground   — dùng cho các slide còn lại
% ============================================================
\newcommand{\setfrontbackground}{
  \setbeamertemplate{background canvas}{
    \includegraphics[width=\paperwidth, height=\paperheight]{images/FrontBackground.pdf}
  }
}

\newcommand{\setmainbackground}{
  \setbeamertemplate{background canvas}{
    \includegraphics[width=\paperwidth, height=\paperheight]{images/Background.pdf}
  }
}

\newcommand{\setcontentbackground}{
  \setbeamertemplate{background canvas}{
    \includegraphics[width=\paperwidth, height=\paperheight]{images/Background_content.pdf}
  }
}

\newcommand{\setendbackground}{
  \setbeamertemplate{background canvas}{
    \IfFileExists{images/End.pdf}{%
      \includegraphics[width=\paperwidth, height=\paperheight]{images/End.pdf}%
    }{%
      \includegraphics[width=\paperwidth, height=\paperheight]{images/end.pdf}%
    }
  }
}

% ============================================================
% AUTO TOC SLIDE AT EACH SECTION
% ============================================================
\AtBeginSection[]{
  \setcontentbackground
  \begin{frame}
    \frametitle{Mục lục}
    \tableofcontents[currentsection]
  \end{frame}
  \setmainbackground
}
