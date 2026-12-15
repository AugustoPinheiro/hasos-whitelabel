"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";

// Pages whose URL carries a secret (the password-reset token): never sent to ad platforms.
const PRIVATE = ["/entrar/nova-senha"];

/**
 * Meta Pixel and Google Analytics, only when their ids are set. The ids come
 * validated from lib/marketing (server), so they are safe inside the scripts.
 */
export function Analytics({ metaPixelId, gaId }: { metaPixelId: string; gaId: string }) {
  const path = usePathname();
  if (PRIVATE.some((p) => path.startsWith(p))) return null;
  return (
    <>
      {metaPixelId ? (
        <Script id="meta-pixel" strategy="afterInteractive">{`
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${metaPixelId}');fbq('track','PageView');`}</Script>
      ) : null}
      {gaId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">{`
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('js',new Date());gtag('config','${gaId}');`}</Script>
        </>
      ) : null}
    </>
  );
}
