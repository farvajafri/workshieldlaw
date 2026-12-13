import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // LexBridge used to live under /attorneys inside the WorkShield site.
      { source: '/attorneys', destination: '/', permanent: true },
      { source: '/attorneys/sign-in', destination: '/sign-in', permanent: true },
      { source: '/attorneys/sign-up', destination: '/sign-up', permanent: true },
      { source: '/attorneys/dashboard', destination: '/dashboard', permanent: true },
      { source: '/attorneys/post-project', destination: '/post', permanent: true },
      { source: '/attorneys/projects', destination: '/opportunities', permanent: true },
      { source: '/attorneys/projects/:id', destination: '/opportunities/:id', permanent: true },
      // Retired WorkShield employment-law pages.
      { source: '/practice-areas', destination: '/', permanent: true },
      { source: '/how-it-works', destination: '/#how-it-works', permanent: true },
      { source: '/results', destination: '/', permanent: true },
      { source: '/about', destination: '/', permanent: true },
      { source: '/free-consultation', destination: '/', permanent: true },
    ];
  },
};

export default nextConfig;
