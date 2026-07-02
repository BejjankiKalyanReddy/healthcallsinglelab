export default ({ config }) => {
  return {
    ...config,
    android: {
      ...config.android,
      package: "com.healthcall.patient",
    },
    extra: {
      ...config.extra,
      backendIp: "healthcallbackend.ap-south-1.elasticbeanstalk.com",
    },
  };
};
