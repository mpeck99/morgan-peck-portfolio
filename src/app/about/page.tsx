import {
  Accessibility,
  Award,
  Bird,
  BookOpen,
  Cat,
  CodeXml,
  FileCheck,
  LayoutTemplate,
  Linkedin,
  MoveRight,
  PenTool,
  Sprout,
  UserRound,
} from "lucide-react";
import Container from "@/components/layout/Container/Container";
import Section from "@/components/layout/Section/Section";
import Split from "@/components/layout/Split/Split";
import Stack from "@/components/layout/Stack/Stack";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import styles from "./page.module.scss";

// Add your photo to public/images, then set src to its path, such as "/images/morgan.jpg".
const photo = { src: "/images/headshot.jpeg", alt: "Morgan Peck" };

const skills = [
  {
    title: "Front-end",
    icon: <CodeXml />,
    items: [
      "React",
      "Next.js",
      "Vue",
      "Nuxt",
      "TypeScript",
      "JavaScript",
      "HTML",
      "CSS",
      "Sass",
      "PHP",
    ],
  },
  {
    title: "Accessibility",
    icon: <Accessibility />,
    items: [
      "WCAG 2.2 AA",
      "Section 508",
      "ARIA",
      "Manual audits",
      "Automated audits",
      "JAWS",
      "NVDA",
      "VoiceOver",
    ],
  },
  {
    title: "CMS",
    icon: <LayoutTemplate />,
    items: ["Contentstack", "WordPress", "ACF"],
  },
  {
    title: "Design and tools",
    icon: <PenTool />,
    items: ["Figma", "Component architecture", "Responsive design", "Git", "GitHub"],
  },
];

const certifications = [
  { title: "Section 508 Trusted Tester", year: "2024", icon: <Award /> },
  {
    title: "CommonLook PDF Certified Remediator",
    year: "2024",
    icon: <FileCheck />,
  },
];

const interests = [
  {
    title: "Family and cats",
    text: "Time with my family and our two cats.",
    icon: <Cat />,
  },
  {
    title: "Birding",
    text: "Feeding and watching the birds outside.",
    icon: <Bird />,
  },
  { title: "Plants", text: "Caring for my plants.", icon: <Sprout /> },
  {
    title: "Reading",
    text: "Getting lost in a good book.",
    icon: <BookOpen />,
  },
];

export default function About() {
  return (
    <main>
      <Section>
        <Container>
          <Split>
            <div className={styles.intro}>
              <h1>About me</h1>
              <p className={styles.lead}>I’m Morgan, a UX Engineer.</p>
              <p>
                I’ve always loved creating things, and I fell in love with making them on the web. I
                studied web design and development at Full Sail University, and I’ve been in my
                current role since 2018.
              </p>
              <p>
                Today I lead front-end development across websites and applications, build reusable
                components, and turn Figma designs into responsive, accessible interfaces.
              </p>
            </div>
            {photo.src ? (
              <img src={photo.src} alt={photo.alt} className={styles.portrait} />
            ) : (
              <div className={styles.photo}>
                <UserRound aria-hidden="true" />
                <span>Your photo here</span>
              </div>
            )}
          </Split>
        </Container>
      </Section>

      <Section ariaLabelledby="accessibility">
        <Container>
          <div className={styles.callout}>
            <h2 id="accessibility">Everyone deserves to be able to access the web.</h2>
            <div className={styles.calloutBody}>
              <p>
                The more I researched accessibility, the more I realized how true that is. Now I
                lead accessibility audits and fix the issues they uncover. I also write about topics
                like color contrast, alt text, captions and keyboard focus.
              </p>
              <Button href="/blog" variant="outline" icon={<MoveRight />} iconPosition="right">
                Read the blog
              </Button>
            </div>
          </div>
        </Container>
      </Section>

      <Section ariaLabelledby="skills">
        <Container>
          <Stack>
            <h2 id="skills">Skills</h2>
            <div className={styles.skills}>
              {skills.map(({ title, icon, items }) => (
                <Card key={title} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <span className={styles.icon}>{icon}</span>
                    <h3>{title}</h3>
                  </div>
                  <ul className={styles.tags}>
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </Stack>
        </Container>
      </Section>

      <Section ariaLabelledby="certifications">
        <Container>
          <Stack>
            <h2 id="certifications">Certifications</h2>
            <div className={styles.skills}>
              {certifications.map(({ title, year, icon }) => (
                <Card key={title} className={styles.certification}>
                  <span className={styles.icon}>{icon}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{year}</p>
                  </div>
                </Card>
              ))}
            </div>
          </Stack>
        </Container>
      </Section>

      <Section ariaLabelledby="outside">
        <Container>
          <Stack>
            <h2 id="outside">Outside of work</h2>
            <ul className={styles.interests}>
              {interests.map(({ title, text, icon }) => (
                <li key={title}>
                  <span className={styles.interestIcon}>{icon}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </Stack>
        </Container>
      </Section>

      <Section ariaLabelledby="contact">
        <Container>
          <div className={styles.contact}>
            <div>
              <h2 id="contact">Say hello</h2>
              <p>Want to talk about accessibility, front-end development or a project?</p>
            </div>
            <Button
              href="https://www.linkedin.com/in/morganlpeck/"
              variant="outline"
              icon={<Linkedin />}
              iconPosition="left"
            >
              Find me on LinkedIn
            </Button>
          </div>
        </Container>
      </Section>

      <Section ariaLabelledby="credits">
        <Container>
          <div className={styles.credits}>
            <h2 id="credits">Credits</h2>
            <ul>
              <li>
                <a href="https://storyset.com/work">Work illustrations by Storyset</a>
              </li>
              <li>
                <a href="https://storyset.com/data">Data illustrations by Storyset</a>
              </li>
              <li>
                <a href="https://www.flaticon.com/free-icons/splash" title="Splash icons">
                  Splash icons created by Smashicons - Flaticon
                </a>
              </li>
              <li>
                <a href="https://www.flaticon.com/free-icons/tomato" title="tomato icons">
                  Tomato icons created by Flat Icons Design - Flaticon
                </a>
              </li>
              <li>
                <a href="https://www.flaticon.com/free-icons/star" title="star icons">
                  Star icons created by Pixel perfect - Flaticon
                </a>
              </li>
            </ul>
          </div>
        </Container>
      </Section>
    </main>
  );
}
