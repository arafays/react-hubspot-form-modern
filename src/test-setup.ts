import '@testing-library/jest-dom';

// Mock window.hbspt for tests
const mockHbspt = {
  create: jest.fn(),
};

// if (typeof window !== 'undefined') {
//   Object.defineProperty(window, 'hbspt', {
//     value: mockHbspt,
//     writable: true,
//   });
// }

// Mock IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

// Setup fetch mock
global.fetch = jest.fn();

// Mock URL for testing
global.URL = global.URL || {
  createObjectURL: jest.fn(() => 'mocked-url'),
  revokeObjectURL: jest.fn(),
};

// Mock requestAnimationFrame
global.requestAnimationFrame = jest.fn((callback) => {
  return setTimeout(callback, 16);
});
global.cancelAnimationFrame = jest.fn((id) => {
  clearTimeout(id);
});

// Mock MutationObserver
global.MutationObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  takeRecords: jest.fn(),
}));

// Mock performance API
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'performance', {
    value: {
      now: jest.fn(() => Date.now()),
      mark: jest.fn(),
      measure: jest.fn(),
      getEntriesByName: jest.fn(() => []),
      getEntriesByType: jest.fn(() => []),
    },
    writable: true,
  });
}

// Enhanced DOM mocking for integration tests
// Object.defineProperty(document, 'createRange', {
//   value: () => ({
//     setStart: jest.fn(),
//     setEnd: jest.fn(),
//     commonAncestorContainer: {
//       nodeName: 'BODY',
//       ownerDocument: document,
//     },
//     cloneContents: jest.fn(),
//     selectNodeContents: jest.fn(),
//     collapse: jest.fn(),
//   }),
//   writable: true,
// });

// Mock HTMLElement methods that might be used
HTMLElement.prototype.scrollIntoView = jest.fn();

// Mock console methods to reduce noise in tests
// const originalConsoleError = console.error;
// const originalConsoleWarn = console.warn;
// const originalConsoleInfo = console.info;

beforeEach(() => {
  // Reset mocks
  jest.clearAllMocks();

  // Reset HubSpot mock
  // if (typeof window !== 'undefined') {
  //   window.hbspt = mockHbspt;
  // }

  // Reset DOM state for each test
  // document.head.innerHTML = '';
  // document.body.innerHTML = '';

  // Suppress specific console messages
  // console.error = jest.fn((message) => {
  //   if (
  //     typeof message === 'string' &&
  //     (message.includes('Warning: ReactDOM.render') ||
  //       message.includes('Warning: componentWillReceiveProps') ||
  //       message.includes('Warning: An update to') ||
  //       message.includes('not wrapped in act') ||
  //       message.includes('Warning: useLayoutEffect does nothing on the server') ||
  //       message.includes('Warning: Expected server HTML to contain'))
  //   ) {
  //     return;
  //   }
  //   originalConsoleError(message);
  // });

  // console.warn = jest.fn((message) => {
  //   if (
  //     typeof message === 'string' &&
  //     (message.includes('componentWillReceiveProps') ||
  //       message.includes('Warning: React does not recognize') ||
  //       message.includes('validateDOMNesting'))
  //   ) {
  //     return;
  //   }
  //   originalConsoleWarn(message);
  // });

  // console.info = jest.fn((message) => {
  //   // Suppress info logs in tests unless specifically needed
  //   if (process.env.NODE_ENV === 'test' && !process.env.VERBOSE_LOGS) {
  //     return;
  //   }
  //   originalConsoleInfo(message);
  // });
});

afterEach(() => {
  // console.error = originalConsoleError;
  // console.warn = originalConsoleWarn;
  // console.info = originalConsoleInfo;

  // Clean up any remaining timers
  jest.clearAllTimers();

  // Restore any mocked modules
  jest.restoreAllMocks();
});
