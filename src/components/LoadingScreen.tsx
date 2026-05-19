import loadingScreenGif from "@/assets/loading-screen.gif";

const LoadingScreen = () => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950">
      <img
        src={loadingScreenGif}
        alt="Loading"
        className="h-full w-full object-cover"
      />
    </div>
  );
};

export default LoadingScreen;
