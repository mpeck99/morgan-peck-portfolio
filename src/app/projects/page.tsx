import ProjectCard from "@/components/blocks/ProjectCard/ProjectCard";
import Container from "@/components/layout/Container/Container";
import Grid from "@/components/layout/Grid/Grid";
import Section from "@/components/layout/Section/Section";
import Stack from "@/components/layout/Stack/Stack";
import { projects } from "@/data/projects";

export default function Projects() {
  return (
    <main>
      <Section>
        <Container>
          <Stack>
            <h1>Projects</h1>

            <Grid>
              {projects.map((project, index) => (
                <ProjectCard key={project.title} index={index} {...project} />
              ))}
            </Grid>
          </Stack>
        </Container>
      </Section>
    </main>
  );
}
