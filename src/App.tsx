import React from 'react';
import { Button } from '@/components/ui/button';

/**
 * Main application component for StackFast Full-Stack Builder
 */
export function App(): React.ReactElement {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-8">
        <h1 className="text-4xl font-bold text-foreground">
          StackFast Full-Stack Builder
        </h1>
        <p className="mt-4 text-muted-foreground">
          Build your perfect tech stack with confidence
        </p>
        <div className="mt-8 flex gap-4">
          <Button>Get Started</Button>
          <Button variant="outline">Learn More</Button>
        </div>
      </div>
    </div>
  );
}
