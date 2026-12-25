/** A flat roof to pin the tags to. */
export function GuideRoof() {
  return (
    <svg viewBox="0 0 480 330" aria-hidden="true">
      <path className="r-wall" d="M84 178H396V300H84Z" />
      <path className="r-roof" d="M110 90H370L430 196H50Z" />
      <path className="r-roof" d="M316 48H348V100H316Z" />
      <path
        className="r-panel"
        d="M150 108H198L187 142H130ZM206 108H254V142H195ZM262 108H310L321 142H262ZM126 150H184L173 184H106ZM192 150H254V184H181ZM262 150H324L335 184H262Z"
      />
      <path className="r-window" d="M124 218H172V262H124Z" />
      <path className="r-door" d="M222 218H264V300H222Z" />
      <path className="r-battery" d="M326 226H362V286H326Z" />
      <path className="r-ground" d="M0 300H480V304H0Z" />
    </svg>
  );
}
