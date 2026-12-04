import { GoogleReCaptchaProvider } from "react-google-recaptcha-v3";
import React, { ReactNode } from "react";
import { getEnvVar } from "@/src/compat/env";

interface Props {
  children: ReactNode;
}

const ReCaptchaProviderWrapper = ({ children }: Props) => {
  return (
    <GoogleReCaptchaProvider
      reCaptchaKey={getEnvVar("NEXT_PUBLIC_RECAPTCHA_SITE_KEY")}
      useRecaptchaNet
      scriptProps={{ async: true, defer: true, appendTo: "body" }}
    >
      {children}
    </GoogleReCaptchaProvider>
  );
};

export default ReCaptchaProviderWrapper;
