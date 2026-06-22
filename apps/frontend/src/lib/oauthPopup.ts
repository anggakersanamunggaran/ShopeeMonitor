/**
 * OAuth Popup Manager
 * Handles opening OAuth flow in a popup window and listening for postMessage callbacks
 */

interface OAuthPopupConfig {
  url: string;
  onSuccess: (data: any) => void;
  onError: (error: string) => void;
  onClose: () => void;
}

interface OAuthMessage {
  type: 'oauth-success' | 'oauth-error';
  data?: any;
  error?: string;
}

export class OAuthPopupManager {
  private popup: Window | null = null;
  private pollInterval: number | null = null;
  private messageListener: ((event: MessageEvent) => void) | null = null;

  /**
   * Open OAuth popup window
   */
  openPopup(config: OAuthPopupConfig): void {
    // Popup dimensions
    const width = 600;
    const height = 700;

    // Center the popup on screen
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    // Open popup
    this.popup = window.open(
      config.url,
      'shopee_oauth',
      `width=${width},height=${height},left=${left},top=${top},toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes`
    );

    // Check if popup was blocked
    if (!this.popup || this.popup.closed) {
      config.onError('Popup blocked. Please allow popups for this site.');
      return;
    }

    // Poll to detect manual close
    this.pollInterval = window.setInterval(() => {
      if (this.popup && this.popup.closed) {
        this.cleanup();
        config.onClose();
      }
    }, 500);

    // Listen for postMessage from popup
    this.messageListener = (event: MessageEvent) => {
      // Validate origin
      const allowedOrigin = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || window.location.origin;
      if (event.origin !== allowedOrigin) {
        console.warn('Received message from unauthorized origin:', event.origin);
        return;
      }

      const message = event.data as OAuthMessage;

      if (message.type === 'oauth-success') {
        config.onSuccess(message.data);
        this.cleanup();
      } else if (message.type === 'oauth-error') {
        config.onError(message.error || 'OAuth failed');
        this.cleanup();
      }
    };

    window.addEventListener('message', this.messageListener);
  }

  /**
   * Check if popup is blocked
   */
  isPopupBlocked(): boolean {
    return this.popup === null || this.popup.closed;
  }

  /**
   * Close popup manually
   */
  closePopup(): void {
    if (this.popup && !this.popup.closed) {
      this.popup.close();
    }
    this.cleanup();
  }

  /**
   * Clean up event listeners and intervals
   */
  cleanup(): void {
    // Clear poll interval
    if (this.pollInterval !== null) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    // Remove message listener
    if (this.messageListener) {
      window.removeEventListener('message', this.messageListener);
      this.messageListener = null;
    }

    // Clear popup reference
    this.popup = null;
  }
}
