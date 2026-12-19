import React from 'react';

const AD_IFRAME_SRC_DOC = `<!doctype html>
<html lang="ar">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        overflow: hidden;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
      }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key' : 'eb8715fa6867f7d5181592986274186f',
        'format' : 'iframe',
        'height' : 60,
        'width' : 468,
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="https://bicea.org/22/eb8715fa6867f7d5181592986274186f"></script>
  </body>
</html>`;

export const AdBanner: React.FC = () => {
  return (
    <div className="print:hidden w-full flex flex-col items-center justify-center py-2">
      <div className="w-full max-w-[468px] overflow-x-auto flex items-center justify-center rounded-lg">
        <iframe
          title="إعلان"
          srcDoc={AD_IFRAME_SRC_DOC}
          width={468}
          height={60}
          loading="lazy"
          scrolling="no"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          className="border-0 w-[468px] h-[60px] shrink-0 bg-transparent block"
        />
      </div>
    </div>
  );
};
