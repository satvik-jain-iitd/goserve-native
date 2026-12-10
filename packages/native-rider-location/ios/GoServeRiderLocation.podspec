require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'GoServeRiderLocation'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = package['description']
  s.license        = 'UNLICENSED'
  s.author         = 'GoServe'
  s.homepage       = 'https://goserve.in'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: 'https://github.com/satvik-jain-iitd/goserve-native.git' }
  s.static_framework = true
  s.source_files   = '**/*.{h,m,swift}'
  s.requires_arc   = true
  s.dependency 'ExpoModulesCore'
end
