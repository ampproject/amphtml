import '../amp-brid-player';
import {Services} from '#service';

import {listenOncePromise} from '#utils/event-helper';
import {user} from '#utils/log';

import {VideoEvents_Enum} from '../../../../src/video-interface';

describes.realWin(
  'amp-brid-player',
  {
    amp: {
      extensions: ['amp-brid-player'],
    },
  },
  (env) => {
    let win, doc;
    let timer;

    beforeEach(() => {
      win = env.win;
      doc = win.document;
      timer = Services.timerFor(win);
    });

    function getBridPlayer(attributes, opt_responsive, config, alias = false) {
      const bc = alias
        ? doc.createElement('amp-target-video-player')
        : doc.createElement('amp-brid-player');

      for (const key in attributes) {
        bc.setAttribute(key, attributes[key]);
      }
      bc.setAttribute('width', '640');
      bc.setAttribute('height', '360');
      if (opt_responsive) {
        bc.setAttribute('layout', 'responsive');
      }

      // create config element(s) if provided
      const configs = config ? [].concat(config) : [];
      for (const c of configs) {
        const configElement = doc.createElement('script');
        configElement.setAttribute('type', 'application/json');
        if (typeof c == 'string') {
          configElement.textContent = c;
        } else {
          configElement.textContent = JSON.stringify(c);
        }
        bc.appendChild(configElement);
      }

      // see yt test implementation
      timer
        .promise(50)
        .then(() => bc.getImpl())
        .then((impl) => {
          const bridTimerIframe = bc.querySelector('iframe');

          impl.handleBridMessage_({
            origin: 'https://services.brid.tv',
            source: bridTimerIframe.contentWindow,
            data: 'Brid|0|trigger|ready',
          });
        });
      doc.body.appendChild(bc);
      return bc
        .buildInternal()
        .then(() => {
          bc.layoutCallback();
        })
        .then(() => bc);
    }

    it('renders', () => {
      return getBridPlayer({
        'data-partner': '264',
        'data-player': '4144',
        'data-video': '13663',
      }).then((bc) => {
        const iframe = bc.querySelector('iframe');
        expect(iframe).to.not.be.null;
        expect(iframe.tagName).to.equal('IFRAME');
        expect(iframe.src).to.equal(
          'https://services.brid.tv/services/iframe/video/13663/264/4144/0/1/?amp=1'
        );
      });
    });

    it('renders alias', () => {
      return getBridPlayer(
        {
          'data-partner': '264',
          'data-player': '4144',
          'data-video': '13663',
        },
        null,
        null,
        true
      ).then((bc) => {
        const iframe = bc.querySelector('iframe');
        expect(iframe).to.not.be.null;
        expect(iframe.tagName).to.equal('IFRAME');
        expect(iframe.src).to.equal(
          'https://services.brid.tv/services/iframe/video/13663/264/4144/0/1/?amp=1'
        );
      });
    });

    it('renders responsively', () => {
      return getBridPlayer(
        {
          'data-partner': '1177',
          'data-player': '979',
          'data-video': '5204',
        },
        true
      ).then((bc) => {
        const iframe = bc.querySelector('iframe');
        expect(iframe).to.not.be.null;
        expect(iframe.className).to.match(/i-amphtml-fill-content/);
      });
    });

    it('requires data-partner', () => {
      return allowConsoleError(() => {
        return getBridPlayer({
          'data-player': '4144',
          'data-video': '13663',
        }).should.eventually.be.rejectedWith(
          /The data-partner attribute is required for/
        );
      });
    });

    it('requires data-player', () => {
      return allowConsoleError(() => {
        return getBridPlayer({
          'data-partner': '264',
          'data-video': '13663',
        }).should.eventually.be.rejectedWith(
          /The data-player attribute is required for/
        );
      });
    });

    it('requires data-partner for playlists', () => {
      return allowConsoleError(() => {
        return getBridPlayer({
          'data-player': '4144',
          'data-playlist': '13663',
        }).should.eventually.be.rejectedWith(
          /The data-partner attribute is required for/
        );
      });
    });

    it('requires data-player for playlists', () => {
      return allowConsoleError(() => {
        return getBridPlayer({
          'data-partner': '264',
          'data-playlist': '13663',
        }).should.eventually.be.rejectedWith(
          /The data-player attribute is required for/
        );
      });
    });

    it('requires data-partner for carousels', () => {
      return allowConsoleError(() => {
        return getBridPlayer({
          'data-player': '4144',
          'data-carousel': '459',
        }).should.eventually.be.rejectedWith(
          /The data-partner attribute is required for/
        );
      });
    });

    it('requires data-player for carousels', () => {
      return allowConsoleError(() => {
        return getBridPlayer({
          'data-partner': '264',
          'data-carousel': '459',
        }).should.eventually.be.rejectedWith(
          /The data-player attribute is required for/
        );
      });
    });

    it('config is passed', () => {
      return getBridPlayer(
        {
          'data-partner': '264',
          'data-player': '4144',
          'data-video': '13663',
        },
        null,
        {
          'debug': 1,
        }
      ).then((bc) => {
        const iframe = bc.querySelector('iframe');
        expect(iframe).to.not.be.null;
        expect(iframe.tagName).to.equal('IFRAME');
        expect(iframe.src).to.equal(
          'https://services.brid.tv/services/iframe/video/13663/264/4144/0/1/?amp=1&cust_config=%7B%22debug%22%3A1%7D'
        );
      });
    });

    it('config is passed for alias', () => {
      return getBridPlayer(
        {
          'data-partner': '264',
          'data-player': '4144',
          'data-video': '13663',
        },
        null,
        {
          'debug': 1,
        },
        true
      ).then((bc) => {
        const iframe = bc.querySelector('iframe');
        expect(iframe.src).to.equal(
          'https://services.brid.tv/services/iframe/video/13663/264/4144/0/1/?amp=1&cust_config=%7B%22debug%22%3A1%7D'
        );
      });
    });

    it('URL-encodes reserved characters in the config', () => {
      const config = {'title': 'a&b=c#d+e%f'};
      return getBridPlayer(
        {
          'data-partner': '264',
          'data-player': '4144',
          'data-video': '13663',
        },
        null,
        config
      ).then((bc) => {
        const url = new URL(bc.querySelector('iframe').src);
        expect(url.hash).to.equal('');
        expect(Array.from(url.searchParams.keys())).to.deep.equal([
          'amp',
          'cust_config',
        ]);
        expect(url.searchParams.get('cust_config')).to.equal(
          JSON.stringify(config)
        );
      });
    });

    it('ignores the config and warns with multiple <script> children', () => {
      const warn = env.sandbox.stub(user(doc.body), 'warn');
      return getBridPlayer(
        {
          'data-partner': '264',
          'data-player': '4144',
          'data-video': '13663',
        },
        null,
        [{'debug': 1}, {'debug': 2}]
      ).then((bc) => {
        expect(bc.querySelector('iframe').src).to.equal(
          'https://services.brid.tv/services/iframe/video/13663/264/4144/0/1/?amp=1'
        );
        expect(warn).to.have.been.calledOnceWith(
          'amp-brid-player',
          'Ignoring the <script> config:',
          'Found 2 <script> children. Expected 1.'
        );
      });
    });

    it('does not warn without a <script> child', () => {
      const warn = env.sandbox.stub(user(doc.body), 'warn');
      return getBridPlayer({
        'data-partner': '264',
        'data-player': '4144',
        'data-video': '13663',
      }).then(() => {
        expect(warn).to.not.have.been.called;
      });
    });

    it('should forward events from brid-player to the amp element', async () => {
      const bc = await getBridPlayer(
        {
          'data-partner': '1177',
          'data-player': '979',
          'data-video': '5204',
        },
        true
      );
      const impl = await bc.getImpl();

      const iframe = bc.querySelector('iframe');
      return Promise.resolve()
        .then(() => {
          const p = listenOncePromise(bc, VideoEvents_Enum.PLAYING);
          sendFakeMessage(impl, iframe, 'trigger|play');
          return p;
        })
        .then(() => {
          const p = listenOncePromise(bc, VideoEvents_Enum.MUTED);
          sendFakeMessage(impl, iframe, 'volume|0');
          return p;
        })
        .then(() => {
          const p = listenOncePromise(bc, VideoEvents_Enum.PAUSE);
          sendFakeMessage(impl, iframe, 'trigger|pause');
          return p;
        })
        .then(() => {
          const p = listenOncePromise(bc, VideoEvents_Enum.UNMUTED);
          sendFakeMessage(impl, iframe, 'volume|1');
          return p;
        });
    });

    function sendFakeMessage(impl, iframe, command) {
      impl.handleBridMessage_({
        origin: 'https://services.brid.tv',
        source: iframe.contentWindow,
        data: 'Brid|0|' + command,
      });
    }

    describe('createPlaceholderCallback', () => {
      it('should create a placeholder image', () => {
        return getBridPlayer({
          'data-partner': '264',
          'data-player': '979',
          'data-video': '13663',
        }).then((brid) => {
          const img = brid.querySelector('img');
          expect(img).to.not.be.null;
          expect(img.getAttribute('src')).to.equal(
            'https://cdn.brid.tv/live/partners/264/snapshot/13663.jpg'
          );
          expect(img).to.have.class('i-amphtml-fill-content');
          expect(img).to.have.attribute('placeholder');
          expect(img.getAttribute('alt')).to.equal('Loading video');
          expect(img.getAttribute('referrerpolicy')).to.equal('origin');
        });
      });
      it('should propagate aria label for placeholder image', () => {
        return getBridPlayer({
          'data-partner': '264',
          'data-player': '979',
          'data-video': '13663',
          'aria-label': 'great video',
        }).then((brid) => {
          const img = brid.querySelector('img');
          expect(img).to.not.be.null;
          expect(img.getAttribute('alt')).to.equal(
            'Loading video - great video'
          );
        });
      });
    });
  }
);
