import React from 'react';

const PDFViewer = () => {
  return (
    <section className="flex w-full flex-col items-center bg-[#232323] py-12">
      <h2 className="mb-4 text-2xl font-bold text-yellow-400">
        Información Adicional
      </h2>
      <div className="h-175 w-full max-w-4xl overflow-hidden rounded border-2 border-yellow-400 bg-white">
        <iframe
          src="/doc/Home_Gold_Lion_Painting_Inc_2000_LETHAL%20(1).pdf"
          title="Gold Lion Painting PDF"
          width="100%"
          height="100%"
          className="h-full w-full"
        />
      </div>
    </section>
  );
};

export default PDFViewer;
