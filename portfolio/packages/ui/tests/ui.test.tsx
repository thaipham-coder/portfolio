import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
  Avatar,
  AvatarFallback,
  Bubble,
  BubbleContent,
  Button,
  CodeBlock,
  CodeBlockContent,
  Container,
  InputGroup,
  InputGroupTextarea,
  Item,
  ItemTitle,
  Message,
  MessageContent,
  MessageScrollerProvider,
  ProjectCard,
  SectionHeading,
  Trace,
  TraceLine,
} from '../src';

describe('ProjectCard', () => {
  it('renders the title, description and every tag', () => {
    const html = renderToStaticMarkup(
      <ProjectCard
        title="Portfolio site"
        description="A personal site built with Next.js"
        tags={['next.js', 'tailwind']}
        href="https://example.com"
      />,
    );

    expect(html).toContain('Portfolio site');
    expect(html).toContain('A personal site built with Next.js');
    expect(html).toContain('next.js');
    expect(html).toContain('tailwind');
    expect(html).toContain('href="https://example.com"');
  });

  it('renders every tag as a list item', () => {
    const html = renderToStaticMarkup(
      <ProjectCard title="Scheduling" description="Bookings" tags={['react', 'typescript', 'stripe']} />,
    );

    expect(html.match(/<li/g)).toHaveLength(3);
  });
});

describe('Container', () => {
  it('renders children and merges an optional className', () => {
    const html = renderToStaticMarkup(
      <Container className="custom-class">
        <p>Hello</p>
      </Container>,
    );

    expect(html).toContain('Hello');
    expect(html).toContain('custom-class');
  });
});

describe('SectionHeading', () => {
  it('renders the eyebrow and description when provided', () => {
    const html = renderToStaticMarkup(
      <SectionHeading eyebrow="Work" title="Projects" description="Things I built" />,
    );

    expect(html).toContain('Work');
    expect(html).toContain('Projects');
    expect(html).toContain('Things I built');
  });

  it('omits the eyebrow and description when they are not provided', () => {
    const html = renderToStaticMarkup(<SectionHeading title="Projects" />);

    expect(html).toContain('Projects');
    expect(html).not.toContain('Things I built');
  });
});

describe('Button', () => {
  it('renders a link when the render prop is provided', () => {
    const html = renderToStaticMarkup(
      <Button render={<a href="/contact" />} nativeButton={false}>
        Get in touch
      </Button>,
    );

    expect(html).toContain('<a');
    expect(html).toContain('href="/contact"');
    expect(html).toContain('Get in touch');
  });

  it('renders a button with the ghost variant', () => {
    const html = renderToStaticMarkup(<Button variant="ghost">Read more</Button>);

    expect(html).toContain('<button');
    expect(html).toContain('Read more');
    expect(html).not.toContain('bg-primary');
  });
});

describe('Avatar', () => {
  it('hiện fallback khi không có ảnh', () => {
    const html = renderToStaticMarkup(
      <Avatar>
        <AvatarFallback>PT</AvatarFallback>
      </Avatar>,
    );
    expect(html).toContain('PT');
  });
});

it('exports the AI Elements building blocks', () => {
  const html = renderToStaticMarkup(
    <MessageScrollerProvider>
      <Message><MessageContent><Bubble><BubbleContent>Hello</BubbleContent></Bubble></MessageContent></Message>
      <InputGroup><InputGroupTextarea defaultValue="cmd" /></InputGroup>
      <Trace><TraceLine>Running</TraceLine></Trace>
      <CodeBlock><CodeBlockContent>const x = 1</CodeBlockContent></CodeBlock>
      <Item><ItemTitle>Approve?</ItemTitle></Item>
    </MessageScrollerProvider>,
  );
  expect(html).toContain('Hello');
  expect(html).toContain('cmd');
  expect(html).toContain('Running');
  expect(html).toContain('const x = 1');
  expect(html).toContain('Approve?');
});
