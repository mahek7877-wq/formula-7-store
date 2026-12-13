import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="text-6xl font-extrabold text-primary">404</p>
        <p className="mt-2 text-muted-foreground">This page doesn't exist.</p>
        <Button asChild className="mt-6">
          <Link to="/">Back to store</Link>
        </Button>
      </div>
    </div>
  );
}
