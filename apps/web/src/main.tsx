import { ClerkProvider } from "@clerk/react";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { env } from "@/env";
import { accent } from "@/lib/accent";
import { convex, useSession } from "@/lib/convex";
import { hideAmounts } from "@/lib/hide-amounts";
import { startOffline } from "@/lib/start-offline";
import { theme } from "@/lib/theme";
import { routeTree } from "@/routeTree.gen";
import { setHidden } from "@/shared/hide-amounts";
import "@/index.css";

const router = createRouter({ routeTree });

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
startOffline(router);

createRoot(root).render(
  <StrictMode>
    <ClerkProvider publishableKey={env.VITE_CLERK_PUBLISHABLE_KEY}>
      <ConvexProviderWithClerk client={convex} useAuth={useSession}>
        <RouterProvider router={router} />
      </ConvexProviderWithClerk>
    </ClerkProvider>
  </StrictMode>
);
