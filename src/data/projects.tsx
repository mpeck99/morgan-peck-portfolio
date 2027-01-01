import { Accessibility, Palette, Film } from "lucide-react";

export const projects = [
  {
    title: "Accessibility Blog",
    icon: <Accessibility />,
    description:
      "A collection of articles exploring web accessibility, frontend development, and the practices behind building more inclusive digital experiences.",
    link: {
      title: "View my blog",
      url: "/blog",
    },
    image: {
      url: "/images/icon-accessibility.svg",
      alt: "",
    },
  },
  {
    title: "Movie Library",
    icon: <Film />,
    description:
      "A browsable collection of more than 600 movies, with posters, ratings, cast, and plot details for each film.",
    link: {
      title: "Browse the movies",
      url: "/projects/movies",
    },
    image: {
      url: "/images/movie-clapperboard.svg",
      alt: "",
    },
  },
  {
    title: "Design System",
    icon: <Palette />,
    description: "A reusable component library with tokens, patterns, and documentation.",
    link: {
      title: "View the design system",
      url: "/projects/design-system",
    },
    image: {
      url: "/images/development-icon.svg",
      alt: "",
    },
  },
];
