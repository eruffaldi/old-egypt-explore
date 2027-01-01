IMAGE_NAME = nilo4d
BUILD_DIR = dist

.PHONY: all dev test build clean
all: build

test:
	docker build --target test -t $(IMAGE_NAME):test .

build: test
	@mkdir -p $(BUILD_DIR)
	docker build --target builder -t $(IMAGE_NAME):build .
	docker run --rm -v "$(CURDIR)/$(BUILD_DIR)":/app/dist $(IMAGE_NAME):build npm run package

dev: build
	docker run --rm -it -v "$(CURDIR)/$(BUILD_DIR)":/srv -p 3000:3000 $(IMAGE_NAME):build npx --yes http-server /srv -p 3000

clean:
	rm -rf $(BUILD_DIR) node_modules
	docker rmi -f $(IMAGE_NAME):test $(IMAGE_NAME):build 2>/dev/null || true
