export default ({ config }) => {
  return {
    ...config,
    android: {
      ...config.android,
      package: "com.healthcall.patient",
    },
    extra: {
      ...config.extra,
      backendIp: "backend.healthcall.co.in",
    },
  };
};
