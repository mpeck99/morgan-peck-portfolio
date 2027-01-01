import BlogCard from "@/components/blocks/BlogCard/BlogCard";
import ProjectCard from "@/components/blocks/ProjectCard/ProjectCard";
import Container from "@/components/layout/Container/Container";
import Grid from "@/components/layout/Grid/Grid";
import Section from "@/components/layout/Section/Section";
import Stack from "@/components/layout/Stack/Stack";
import HeroBanner from "@/components/sections/HeroBanner";
import Button from "@/components/ui/Button/Button";
import { projects } from "@/data/projects";
import { getRecentPosts } from "@/lib/blog";
import { MoveRight } from "lucide-react";

export default function Home() {
  const recentPosts = getRecentPosts(3);
  return (
    <main>
      <HeroBanner
        eyebrow="Welcome"
        title={
          <>
            Hi, I'm <span className="highlight">Morgan</span>
          </>
        }
        tagline="Building accessible digital experiences."
        description="I’m a UX Engineer who builds user-focused interfaces through thoughtful frontend development, accessibility, and a passion for creating better experiences on the web."
        image="/images/hero-banner-coding.svg"
      />
      <Section>
        <Container>
          <Stack>
            <h2>Featured Projects</h2>
            <Grid>
              {projects
                .filter((project) => project.featured)
                .slice(0, 3)
                .map((project, index) => (
                  <ProjectCard key={project.title} index={index} {...project} />
                ))}
            </Grid>
            <Button href="/projects" variant="outline" icon={<MoveRight />} iconPosition="right">
              View more projects
            </Button>
          </Stack>
        </Container>
      </Section>
      <Section>
        <Container>
          <Stack>
            <h2>Recent posts</h2>
            <Grid>
              {recentPosts.map((post) => (
                <BlogCard key={post.slug} {...post} />
              ))}
            </Grid>
            <Button href="/blog" variant="outline" icon={<MoveRight />} iconPosition="right">
              View more blog posts
            </Button>
          </Stack>
        </Container>
      </Section>
    </main>
  );
}
