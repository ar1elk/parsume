module github.com/ar1elk/cheetah-res/packages/sdk-go/examples/file-watcher

go 1.21

require (
	github.com/ar1elk/cheetah-res/packages/sdk-go v0.0.0
	github.com/fsnotify/fsnotify v1.8.0
)

require golang.org/x/sys v0.13.0 // indirect

replace github.com/ar1elk/cheetah-res/packages/sdk-go => ../..
