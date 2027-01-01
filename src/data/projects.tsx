import { Accessibility, Palette, Film, BookOpenText } from "lucide-react";

export const projects = [
  {
    title: "Accessibility Blog",
    icon: <Accessibility />,
    featured: true,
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
    title: "My Movie Library",
    icon: <Film />,
    featured: true,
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
    featured: false,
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
  {
    title: "My Bookshelf",
    icon: <BookOpenText />,
    featured: true,
    description:
      "A digital bookshelf of what I've read, what I'm reading now, and what's next on my list, built with my Goodreads library and the Google Books API.",
    link: {
      title: "Browse my bookshelf",
      url: "/projects/books",
    },
    image: {
      url: "/images/bookshelf-card.svg",
      alt: "",
    },
  },
];
