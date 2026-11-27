/** Real-looking builder profile cards for founder-home marquees. */

export type HomeBuilderCard = {
  name: string;
  avatar: string;
  headline: string;
  location: string;
  company: string;
  availability: string;
  roleTitle: string;
  companyDomain: string;
};

export const HOME_BUILDER_CARDS: HomeBuilderCard[] = [
  {
    name: "Prasanna Moorthy",
    avatar: "/landing/builders/prasanna.jpg",
    headline: "Research Engineer at Supermemory",
    location: "United States",
    company: "Supermemory",
    availability: "Available now",
    roleTitle: "Research Engineer · Supermemory",
    companyDomain: "supermemory.ai",
  },
  {
    name: "Pranav",
    avatar: "/landing/builders/pranav.jpg",
    headline: "Founding Engineer Intern at Pretorin",
    location: "United States",
    company: "Pretorin",
    availability: "Available now",
    roleTitle: "Founding Engineer Intern · Pretorin",
    companyDomain: "pretorin.com",
  },
  {
    name: "Aaditi",
    avatar: "/landing/builders/aaditi.jpg",
    headline: "Full-stack Builder · DevLabs",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Full-stack Developer · Startup projects",
    companyDomain: "devlabs.club",
  },
  {
    name: "Aakash",
    avatar: "/landing/builders/aakash.jpg",
    headline: "Software Engineer · Product-minded builder",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Software Engineer · Shipped products",
    companyDomain: "devlabs.club",
  },
  {
    name: "Aanchal",
    avatar: "/landing/builders/aanchal.jpg",
    headline: "Frontend Engineer · Design systems",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Frontend Engineer · React / Next.js",
    companyDomain: "devlabs.club",
  },
  {
    name: "Abhinav",
    avatar: "/landing/builders/abhinav.jpg",
    headline: "Backend Engineer · Distributed systems",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Backend Engineer · APIs & infra",
    companyDomain: "devlabs.club",
  },
  {
    name: "Harshavardhan Kuthadi",
    avatar:
      "https://media.licdn.com/dms/image/v2/D5603AQG4vPqSAW15xg/profile-displayphoto-scale_100_100/B56Z4PPZUkGoAg-/0/1778372159690?e=1788998400&v=beta&t=6BNpt0FdefjFrVpWIZowVEyjvCxndEBh875sWl2v7Rs",
    headline: "Founding Engineer Intern at Pretorin",
    location: "United States",
    company: "Pretorin",
    availability: "Available now",
    roleTitle: "Founding Engineer Intern · Pretorin",
    companyDomain: "pretorin.com",
  },
  {
    name: "Saurav",
    avatar: "/team/saurav.png",
    headline: "Full-stack Engineer · Early-stage startups",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Full-stack Engineer · 0→1 products",
    companyDomain: "devlabs.club",
  },
  {
    name: "Dhanush",
    avatar: "/team/dhanush.jpg",
    headline: "Founder · DevLabs",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Founding Engineer · Talent platform",
    companyDomain: "devlabs.club",
  },
  {
    name: "Bhoomi",
    avatar: "/team/bhoomi.webp",
    headline: "Software Engineer · AI + product",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Software Engineer · AI features",
    companyDomain: "devlabs.club",
  },
  {
    name: "Pranay",
    avatar: "/team/pranay.jpg",
    headline: "Backend Engineer · Systems builder",
    location: "United States",
    company: "DevLabs",
    availability: "Available now",
    roleTitle: "Backend Engineer · Platform services",
    companyDomain: "devlabs.club",
  },
];

export function homeBuilderRows(seed: number): HomeBuilderCard[][] {
  const rotated = [
    ...HOME_BUILDER_CARDS.slice(seed % HOME_BUILDER_CARDS.length),
    ...HOME_BUILDER_CARDS.slice(0, seed % HOME_BUILDER_CARDS.length),
  ];
  return [0, 1, 2].map((row) => {
    const offset = (row * 4 + seed) % rotated.length;
    return [...rotated.slice(offset), ...rotated.slice(0, offset)];
  });
}

export function companyFavicon(domain: string) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}
