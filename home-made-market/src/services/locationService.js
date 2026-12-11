export const getUserLocation = () => {
  navigator.geolocation.getCurrentPosition(
    (position) => {
      console.log(
        position.coords.latitude,
        position.coords.longitude
      );
    },
    (error) => {
      console.log(error);
    }
  );
};