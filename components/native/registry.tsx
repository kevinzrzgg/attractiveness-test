import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import AboutPage from "./AboutPage";
import AttractivenessScalePage from "./AttractivenessScalePage";
import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import FaceAttractivenessScorePage from "./FaceAttractivenessScorePage";
import FaceMeasurementsPage from "./FaceMeasurementsPage";
import FacialSymmetryTestPage from "./FacialSymmetryTestPage";
import GoldenRatioFaceTestPage from "./GoldenRatioFaceTestPage";
import LevelsOfAttractivenessPage from "./LevelsOfAttractivenessPage";
import NewPage from "./NewPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import ReportPage from "./ReportPage";
import TermsPage from "./TermsPage";
import WhatIsAnAttractivenessTestPage from "./WhatIsAnAttractivenessTestPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/about/": AboutPage,
  "/attractiveness-scale/": AttractivenessScalePage,
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/face-attractiveness-score/": FaceAttractivenessScorePage,
  "/face-measurements/": FaceMeasurementsPage,
  "/facial-symmetry-test/": FacialSymmetryTestPage,
  "/golden-ratio-face-test/": GoldenRatioFaceTestPage,
  "/levels-of-attractiveness/": LevelsOfAttractivenessPage,
  "/new-page/": NewPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/report/": ReportPage,
  "/terms/": TermsPage,
  "/what-is-an-attractiveness-test/": WhatIsAnAttractivenessTestPage,
};

