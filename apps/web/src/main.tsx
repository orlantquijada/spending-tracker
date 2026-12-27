import { ClerkProvider, useAuth } from "@clerk/react";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { env } from "@/env";
import { accent } from "@/lib/accent";
import { hideAmounts } from "@/lib/hide-amounts";
import { theme } from "@/lib/theme";
import { routeTree } from "@/routeTree.gen";
import { setHidden } from "@/shared/hide-amounts";
import "@/index.css";

const router = createRouter({ routeTree });
const convex = new ConvexReactClient(env.VITE_CONVEX_URL);

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const root = document.querySelector("#root");

if (!root) {
  throw new Error("Root element not found");
}

accent.show(accent.get());
theme.show(theme.get());
setHidden(hideAmounts.get());

createRoot(root).render(
  <StrictMode>
    <ClerkProvider publishableKey={env.VITE_CLERK_PUBLISHABLE_KEY}>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        <RouterProvider router={router} />
      </ConvexProviderWithClerk>
    </ClerkProvider>
  </StrictMode>
);
