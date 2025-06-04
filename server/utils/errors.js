class WebAuthnError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'WebAuthnError';
    this.code = code;
  }
}

class VerificationError extends WebAuthnError {
  constructor(message) {
    super(message, 'VERIFICATION_FAILED');
  }
}

class RegistrationError extends WebAuthnError {
  constructor(message) {
    super(message, 'REGISTRATION_FAILED');
  }
}

class AuthenticationError extends WebAuthnError {
  constructor(message) {
    super(message, 'AUTHENTICATION_FAILED');
  }
}

class InvalidStateError extends WebAuthnError {
  constructor(message) {
    super(message, 'INVALID_STATE');
  }
}

class InvalidOriginError extends WebAuthnError {
  constructor(message) {
    super(message, 'INVALID_ORIGIN');
  }
}

module.exports = {
  WebAuthnError,
  VerificationError,
  RegistrationError,
  AuthenticationError,
  InvalidStateError,
  InvalidOriginError
}; 